// const stripBytecodeMetadata = (baseBytecode, includedBytecodes) => {
//     let baseBytecodeCopy = baseBytecode;
//     for (let i = 0; i < includedBytecodes.length; i++) {
//         const includedBytecodeIndex = baseBytecodeCopy.indexOf(includedBytecodes[i].data);
//         if (includedBytecodeIndex > -1) {
//             baseBytecodeCopy = removeMetadata(baseBytecodeCopy.substring(0, includedBytecodeIndex)) + baseBytecodeCopy.substring(includedBytecodeIndex + includedBytecodes[i].metadataLength);
//         }
//     }
//     const strippedBytecode = removeMetadata(baseBytecodeCopy);
//     return strippedBytecode
// }

const removeMetadata = (bytecode) => {
    // Last 2 bytes contains metadata length
    const metadataLength = parseInt(bytecode.slice(bytecode.length - 4, bytecode.length), 16) * 2;

    // We strip the metadata + the last 2 bytes
    return bytecode.slice(0, bytecode.length - 4 - metadataLength);
};

function stripBytecodeMetadata(bytecode) {
    if (!bytecode || bytecode.length < 4) return bytecode;

    // Ensure no "0x" prefix for processing
    let hex = bytecode.startsWith("0x") ? bytecode.slice(2) : bytecode;

    // Last 2 bytes (4 hex chars) give the metadata length in bytes
    const metadataLengthHex = hex.slice(-4);
    const metadataLength = parseInt(metadataLengthHex, 16) * 2; // convert to hex chars

    // Metadata = metadataLength chars + the 4 chars length footer
    const cutIndex = hex.length - metadataLength - 4;
    if (cutIndex < 0) {
        // Malformed, fallback: just return input
        return "0x" + hex;
    }

    return "0x" + hex.slice(0, cutIndex);
}


module.exports = async function(db, payload) {
    const VALID_EVM_VERSIONS = ['homestead', 'tangerineWhistle', 'spuriousDragon', 'byzantium', 'constantinople', 'petersburg', 'istanbul', 'berlin', 'london', 'paris', 'shanghai', 'cancun'];
    let webSolcLoader;
    try {
        webSolcLoader = require('web-solc');
    } catch(err) {
        throw new Error('web-solc is not installed on the server. Please add the dependency.');
    }
    const code = payload.code;

    if (!code.sources)
        throw new Error('Missing source code.');

    const imports = payload.code.imports || {};
    const compilerVersion = payload.compilerVersion;
    const contractAddress = payload.contractAddress;
    const constructorArguments = payload.constructorArguments || '';
    const contractName = payload.contractName;
    const optimizer = payload.optimizer || false;
    const runs = payload.runs;
    const evmVersion = payload.evmVersion;
    const viaIR = payload.viaIR || null;
    console.log("payload", payload);
    

    // Use workspace ID 1 for single-tenant mode
    const workspaceId = 1;

    console.log("evmVersion", evmVersion);
    
    if (evmVersion && VALID_EVM_VERSIONS.indexOf(evmVersion) === -1)
        throw new Error(`Invalid EVM version "${evmVersion}". Valid versions are: ${VALID_EVM_VERSIONS.join(', ')}.`);

    if (optimizer && parseInt(runs) < 0)
        throw new Error('"runs" must be greater than 0.')

    console.log("compilerVersion", compilerVersion);
    
    // Load browser-equivalent compiler via web-solc to match FE bytecode
    const { fetchAndLoadSolc } = webSolcLoader;
    let compiler;
    try {
        // Accept exact version or range; fall back to a sane default if not provided
        const requestedVersion = compilerVersion && typeof compilerVersion === 'string' && compilerVersion.trim().length > 0
            ? compilerVersion
            : '^0.8.0';
        compiler = await fetchAndLoadSolc(requestedVersion);
    } catch(loadErr) {
        throw new Error(loadErr && loadErr.message ? loadErr.message : 'Failed to load Solidity compiler with web-solc');
    }

    const inputs = {
        language: 'Solidity',
        sources: code.sources,
        settings: {
          outputSelection: {
            '*': {
              '*': ['*'],
            },
          },
            optimizer: {
                enabled: optimizer,
                runs: optimizer ? runs : 0
            },
            evmVersion: evmVersion
        }
    };

    // If it's false, we don't want to set it at all
    if (viaIR === true)
        inputs['settings']['viaIR'] = true;

    const missingImports = [];

    let compiledCode;
    const importCallback = { import : function(path) {
        if (!imports[path]) {
            missingImports.push(path);
            return { content: null };
        }
        else
            return imports[path];
    }};
    // Prefer object input for web-solc to avoid JSONError; parse string output if returned
    console.log("inputs are ", inputs);
    
    compiledCode = compiler.compile(inputs, importCallback);

    if (missingImports.length)
        throw new Error(`Missing following imports: ${missingImports.join(', ')}`);

    const parsedCompiledCode = typeof compiledCode === 'string' ? JSON.parse(compiledCode) : compiledCode;

    if (parsedCompiledCode.errors) {
        for (let error of parsedCompiledCode.errors)
            if (error.severity && error.severity != 'warning')
                throw error;
    }

    let contractFile;
    if (payload.contractFile)
        contractFile = payload.contractFile;
    else {
        const files = Object.keys(code.sources);
        files.forEach(f => {
            if (parsedCompiledCode.contracts[f][payload.contractName]) {
                contractFile = f;
                return;
            }
        })
    }
    if (!contractFile || !parsedCompiledCode.contracts[contractFile][contractName])
        throw new Error(`Couldn't find contract "${contractName}" in the uploaded files.`);

    const abi = parsedCompiledCode.contracts[contractFile][contractName].abi;

    // Use deployed runtime bytecode from the compiler output
    let compiledDeployedBytecode = parsedCompiledCode.contracts[contractFile][contractName].evm.deployedBytecode.object || '';

    // Handle libraries if any (link at compile-time); for deployedBytecode, linking should already be reflected
    // Still ensure hex prefix for consistency
    if (!compiledDeployedBytecode.startsWith('0x'))
        compiledDeployedBytecode = `0x${compiledDeployedBytecode}`;

    // Build list of included bytecodes for stripping
    const includedBytecodes = [];
    for (const [name, data] of Object.entries(parsedCompiledCode.contracts[contractFile])) {
        if (name != contractName && data.evm.bytecode.object.length > 0) {
            const includedBytecode = data.evm.bytecode.object;
            const metadataLength = parseInt(includedBytecode.slice(includedBytecode.length - 4, includedBytecode.length), 16) * 2 + 4;
            includedBytecodes.push({ data: removeMetadata(data.evm.bytecode.object), metadataLength: metadataLength });
        }
    }

    // Strip metadata from compiled deployed bytecode
    let compiledRuntimeBytecodeWithoutMetadata = stripBytecodeMetadata(compiledDeployedBytecode).toLowerCase();

    // Fetch on-chain runtime bytecode directly and strip metadata
    const { ethers } = require('@armchain-ethersv6/ethers');
    const workspace = await db.getWorkspaceById(workspaceId);
    if (!workspace || !workspace.rpcServer)
        throw new Error('Workspace RPC not configured.');
    let provider;
    if (workspace.rpcServer.includes('https')) {
        provider = new ethers.JsonRpcProvider(workspace.rpcServer);
    } else if (workspace.rpcServer.startsWith('ws')) {
        provider = new ethers.WebSocketProvider(workspace.rpcServer);
    }
    const onchainRuntimeBytecode = await provider.getCode(contractAddress);
    if (!onchainRuntimeBytecode || onchainRuntimeBytecode === '0x')
        throw new Error('No runtime bytecode at address (is this a proxy or not deployed?).');

    // Try to extract compiler version from deployed bytecode metadata
    let deployedCompilerVersion = null;
    try {
        // The metadata is at the end of the bytecode
        const metadataLength = parseInt(onchainRuntimeBytecode.slice(-4), 16) * 2;
        if (metadataLength > 0 && metadataLength < onchainRuntimeBytecode.length) {
            const metadata = onchainRuntimeBytecode.slice(-4 - metadataLength, -4);
            // Try to parse metadata as JSON to extract compiler version
            try {
                const metadataObj = JSON.parse(Buffer.from(metadata, 'hex').toString());
                deployedCompilerVersion = metadataObj?.compiler?.version || 'unknown';
                console.log("=== DEPLOYED BYTECODE METADATA ===");
                console.log("Deployed compiler version:", deployedCompilerVersion);
            } catch (parseErr) {
                console.log("Could not parse deployed bytecode metadata");
            }
        }
    } catch (err) {
        console.log("Could not extract deployed compiler version:", err.message);
    }

    // Strip metadata from on-chain runtime bytecode
    let deployedRuntimeBytecodeWithoutMetadata = stripBytecodeMetadata(onchainRuntimeBytecode).toLowerCase();

    // Try to get deployment transaction to check original compiler settings
    let deploymentTx = null;
    try {
        deploymentTx = await db.getContractDeploymentTxByAddress(workspaceId, contractAddress);
        if (deploymentTx) {
            console.log("=== DEPLOYMENT TRANSACTION DATA ===");
            console.log("Deployment tx hash:", deploymentTx.hash);
            console.log("Deployment tx data length:", deploymentTx.data ? deploymentTx.data.length : 'N/A');
        }
    } catch (err) {
        console.log("Could not fetch deployment transaction:", err.message);
    }

    console.log("=== COMPILATION SETTINGS ===");
    console.log("Compiler version:", compilerVersion);
    console.log("EVM version:", evmVersion);
    console.log("Optimizer enabled:", optimizer);
    console.log("Optimizer runs:", runs);
    console.log("ViaIR:", viaIR);
    console.log("Constructor args:", constructorArguments);
    console.log("=== BYTECODE COMPARISON ===");
    console.log("Compiled runtime bytecode length:", compiledRuntimeBytecodeWithoutMetadata.length);
    console.log("Deployed runtime bytecode length:", deployedRuntimeBytecodeWithoutMetadata.length);
    console.log("Compiled runtime bytecode (first 200 chars):", compiledRuntimeBytecodeWithoutMetadata.slice(0, 200));
    console.log("Deployed runtime bytecode (first 200 chars):", deployedRuntimeBytecodeWithoutMetadata.slice(0, 200));
    
    // Normalize compiled runtime bytecode by applying immutableReferences from compiler output
    try {
        const deployedSection = parsedCompiledCode.contracts[contractFile][contractName].evm.deployedBytecode;
        const immutableReferences = deployedSection && deployedSection.immutableReferences ? deployedSection.immutableReferences : {};
        const hasImmutables = immutableReferences && Object.keys(immutableReferences).length > 0;
        if (hasImmutables) {
            // Work on hex without 0x
            const compiledHex = compiledRuntimeBytecodeWithoutMetadata.startsWith('0x') ? compiledRuntimeBytecodeWithoutMetadata.slice(2) : compiledRuntimeBytecodeWithoutMetadata;
            const deployedHex = deployedRuntimeBytecodeWithoutMetadata.startsWith('0x') ? deployedRuntimeBytecodeWithoutMetadata.slice(2) : deployedRuntimeBytecodeWithoutMetadata;
            let compiledBuf = Buffer.from(compiledHex, 'hex');
            const deployedBuf = Buffer.from(deployedHex, 'hex');

            let patches = 0;
            for (const refs of Object.values(immutableReferences)) {
                if (!Array.isArray(refs)) continue;
                for (const ref of refs) {
                    const start = ref.start || 0;
                    const length = ref.length || 0;
                    if (length <= 0) continue;
                    // Guard against out-of-bounds
                    if (start + length > compiledBuf.length || start + length > deployedBuf.length) continue;
                    deployedBuf.copy(compiledBuf, start, start, start + length);
                    patches++;
                }
            }
            if (patches > 0) {
                compiledRuntimeBytecodeWithoutMetadata = '0x' + compiledBuf.toString('hex');
                console.log(`Applied ${patches} immutable reference patch(es) to compiled runtime bytecode`);
            }
        }
    } catch (immutableErr) {
        console.log('Immutable normalization skipped/failed:', immutableErr && immutableErr.message);
    }

    if (compiledRuntimeBytecodeWithoutMetadata === deployedRuntimeBytecodeWithoutMetadata) {
        const verificationData = {
            compilerVersion, constructorArguments, runs, contractName,
            evmVersion: evmVersion || VALID_EVM_VERSIONS[VALID_EVM_VERSIONS.length - 1],
            sources: code.sources,
            libraries: code.libraries
        };
        await db.storeContractVerificationData(workspaceId, contractAddress, verificationData);
        await db.storeContractDataWithWorkspaceId(workspaceId, contractAddress, { name: contractName, abi: abi });
        return { verificationSucceded: true };
    }
    else {
        // Emit a short diff to help debugging
        const a = compiledRuntimeBytecodeWithoutMetadata.slice(2);
        const b = deployedRuntimeBytecodeWithoutMetadata.slice(2);
        const len = Math.min(a.length, b.length);
        let i = 0; while (i < len && a[i] === b[i]) i++;
        console.log('Bytecode mismatch at nibble', i, { compiledHead: a.slice(i, i+64), deployedHead: b.slice(i, i+64) });
        throw new Error("Compiled bytecode doesn't match runtime bytecode. Make sure you uploaded the correct source code, linked all the libraries and provided the constructor arguments.");
    }
}
