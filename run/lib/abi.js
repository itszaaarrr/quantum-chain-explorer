const ethers = require('@armchain-ethersv6/ethers');
const { stringifyBns } = require('./utils');

const SELECTORS = require('./abis/selectors.json');
const abis = {
    erc20: require('./abis/erc20.json'),
    erc721: require('./abis/erc721.json')
};
const IUniswapV2Pair = require('./abis/IUniswapV2Pair.json')

function hasFn(abi, name, inputs) {
    return abi.some(
      (item) =>
        item.type === 'function' &&
        item.name === name &&
        JSON.stringify(item.inputs.map(i => i.type)) === JSON.stringify(inputs)
    );
}

const detectStandard = (abi) => {
    const isERC20 =
      hasFn(abi, 'totalSupply', []) &&
      hasFn(abi, 'balanceOf', ['address']) &&
      hasFn(abi, 'transfer', ['address', 'uint256']) &&
      hasFn(abi, 'approve', ['address', 'uint256']) &&
      hasFn(abi, 'allowance', ['address', 'address']);
  
    const isERC721 =
      hasFn(abi, 'balanceOf', ['address']) &&
      hasFn(abi, 'ownerOf', ['uint256']) &&
      hasFn(abi, 'approve', ['address', 'uint256']) &&
      hasFn(abi, 'getApproved', ['uint256']) &&
      hasFn(abi, 'setApprovalForAll', ['address', 'bool']) &&
      hasFn(abi, 'isApprovedForAll', ['address', 'address']) &&
      hasFn(abi, 'transferFrom', ['address', 'address', 'uint256']);
  
    const isERC1155 =
      hasFn(abi, 'balanceOf', ['address', 'uint256']) &&
      hasFn(abi, 'balanceOfBatch', ['address[]', 'uint256[]']) &&
      hasFn(abi, 'setApprovalForAll', ['address', 'bool']) &&
      hasFn(abi, 'isApprovedForAll', ['address', 'address']) &&
      hasFn(abi, 'safeTransferFrom', ['address', 'address', 'uint256', 'uint256', 'bytes']) &&
      hasFn(abi, 'safeBatchTransferFrom', ['address', 'address', 'uint256[]', 'uint256[]', 'bytes']);
  
    return { isERC20, isERC721, isERC1155 };
}

const getV2PoolReserves = (log) => {
    if (log.topics[0] == '0x1c411e9a96e071241c2f21f7726b17ae89e3cab4c78be50e062b03a9fffbbad1') {
        const decoded = decodeLog(log, IUniswapV2Pair);
        return stringifyBns({
            reserve0: decoded.args.reserve0,
            reserve1: decoded.args.reserve1
        });
    }

    return null;
};

const findAbiForFunction = (signature) => {
    const patterns = Object.keys(SELECTORS);

    for (let i = 0; i < patterns.length; i++) {
        const pattern = patterns[i];
        const idx = SELECTORS[pattern].functions.indexOf(signature);
        if (idx > -1) {
            return abis[pattern];
        }
    }
};

const decodeLog = (log, abi) => {
    const ethersInterface = new ethers.Interface(abi);
    let decodedLog;

    try {
        decodedLog = ethersInterface.parseLog(log);
    }
    catch(error) {
        for (const event in ethersInterface.events) {
            try {
                const eventTopic = ethersInterface.getEventTopic(event)
                const fragment = ethersInterface.getEvent(eventTopic);
                decodedLog = new ethers.LogDescription({
                    eventFragment: fragment,
                    name: fragment.name,
                    signature: fragment.format(),
                    topic: ethersInterface.getEventTopic(fragment),
                    args: ethersInterface.decodeEventLog(fragment, log.data, log.topics)
                });
            } catch(_) {
                continue;
            }
        }
    }

    return decodedLog;
};

const getTokenTransfer = (transactionLog) => {
    try {
        if (transactionLog.topics[0] == '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef') {
            let decodedLog;
            for (const [pattern, abi] of Object.entries(abis)) {
                decodedLog = decodeLog(transactionLog, abi);
                if (decodedLog) break;
            }

            if (decodedLog) {
                return stringifyBns({
                    token: transactionLog.address,
                    src: decodedLog.args.from,
                    dst: decodedLog.args.to,
                    amount: decodedLog.args.amount || ethers.BigNumber.from('1'),
                    tokenId: decodedLog.args.tokenId || null
                });
            }
        }
        return null;
    } catch(error) {
        return null;
    }
};

const getTransactionMethodDetails = (transaction, abi) => {
    try {
        const contractAbi = abi ? abi : findAbiForFunction(transaction.data.slice(0, 10))
        console.log("contract's abi :", contractAbi);

        if (!contractAbi) {
            console.log("No contract ABI found for method", transaction.data.slice(0, 10));
            return transaction.data.length > 10 ? {
                sighash: transaction.data.slice(0, 10)
            } : {};
        }

        const jsonInterface = new ethers.Interface(contractAbi);
        const parsedTransactionData = jsonInterface.parseTransaction(transaction);
        console.log("parsed transaction data :", parsedTransactionData);
        
        if (!parsedTransactionData || !parsedTransactionData.fragment) {
            console.log("No function fragment found for method", transaction.data.slice(0, 10), "in ABI");
            return transaction.data.length > 10 ? {
                sighash: transaction.data.slice(0, 10)
            } : {};
        }
        
        const fragment = parsedTransactionData.fragment;

        const label = [`${fragment.name}(`];
        const inputsLabel = [];
        for (let i = 0; i < fragment.inputs.length; i ++) {
            const input = fragment.inputs[i];
            const param = [];
            param.push(input.type)
            if (input.name)
                param.push(` ${input.name}`);
            if (parsedTransactionData.args[i] !== undefined && parsedTransactionData.args[i] !== null)
                param.push(`: ${parsedTransactionData.args[i]}`)
            inputsLabel.push(param.join(''));
        }

        if (inputsLabel.length > 1)
            label.push('\n\t');

        label.push(inputsLabel.join(',\n\t'));

        if (inputsLabel.length > 1)
            label.push('\n');

        label.push(')');

        return {
            name: parsedTransactionData.name,
            label: label.join(''),
            signature: `${fragment.name}(${fragment.inputs.map((input) => `${input.type} ${input.name}`).join(', ')})`
        };
    } catch(error) {
        console.log("getTransactionMethodDetails error:", error.message);
        return transaction.data.length > 10 ? {
            sighash: transaction.data.slice(0, 10)
        } : {};
    }
};

const getDecodedInputData = (transaction, abi) => {
    try {
        if (!transaction.data || transaction.data.length < 10) {
            return null;
        }

        const contractAbi = abi ? abi : findAbiForFunction(transaction.data.slice(0, 10));
        
        if (!contractAbi) {
            return {
                methodId: transaction.data.slice(0, 10),
                methodSignature: null,
                args: []
            };
        }

        const jsonInterface = new ethers.Interface(contractAbi);
        const parsedTransactionData = jsonInterface.parseTransaction(transaction);

        if (!parsedTransactionData || !parsedTransactionData.fragment) {
            console.log("No function fragment found for method", transaction.data.slice(0, 10), "in ABI (getDecodedInputData)");
            return {
                methodId: transaction.data.slice(0, 10),
                methodSignature: null,
                args: []
            };
        }

        const fragment = parsedTransactionData.fragment;

        // Build method signature
        const methodSignature = `${fragment.name}(${fragment.inputs.map(input => `${input.type}${input.name ? ` ${input.name}` : ''}`).join(', ')})`;
        
        // Build args array with indexed status and data
        const args = fragment.inputs.map((input, index) => {
            const value = parsedTransactionData.args[index];
            let stringValue;
            
            try {
                // Convert BigInt and BigNumber-like values to strings
                if (typeof value === 'bigint') {
                    stringValue = value.toString();
                } else if (value && typeof value === 'object' && 'toString' in value) {
                    stringValue = value.toString();
                } else if (Array.isArray(value)) {
                    stringValue = value.map(item => {
                        if (typeof item === 'bigint') return item.toString();
                        if (item && typeof item === 'object' && 'toString' in item) return item.toString();
                        return item;
                    });
                } else {
                    stringValue = value;
                }
            } catch(_) {
                stringValue = value;
            }

            return {
                name: input.name || `arg${index}`,
                type: input.type,
                indexed: false, // Function inputs are never indexed
                data: stringValue
            };
        });

        return {
            methodId: transaction.data.slice(0, 10),
            methodSignature,
            args
        };
    } catch(_error) {
        return {
            methodId: transaction.data.slice(0, 10),
            methodSignature: null,
            args: []
        };
    }
};

module.exports = {
    decodeLog: decodeLog,
    getTokenTransfer: getTokenTransfer,
    getTransactionMethodDetails: getTransactionMethodDetails,
    getDecodedInputData: getDecodedInputData,
    findAbiForFunction: findAbiForFunction,
    getV2PoolReserves: getV2PoolReserves,
    detectStandard: detectStandard
};
