<template>
    <div>
        <v-card class="verification-info-card mb-4" elevation="0">
            <v-card-text>
                <div class="verification-badge mb-3">
                    <v-icon size="small" class="mr-1" color="success" icon="mdi-check-circle"></v-icon>
                    <span v-tooltip="'The contract source code has been verified to match its on-chain bytecode. This doesn\'t mean the contract is safe to interact with.'" class="font-weight-bold">Contract Source Code Verified</span>
                </div>
                <v-row class="mt-3">
                    <v-col cols="6"><b>Contract Name:</b> {{ contract.verification.contractName }}</v-col>
                    <v-col cols="6">
                        <b>Optimizer:</b> <span v-if="contract.verification.runs"><b>Yes</b> with <b>{{ contract.verification.runs }}</b> runs</span>
                        <span v-else>No</span>
                    </v-col>
                </v-row>
                <v-row>
                    <v-col cols="6"><b>Compiler Version:</b> {{ contract.verification.compilerVersion }}</v-col>
                    <v-col cols="6"><b>EVM Version:</b> {{ contract.verification.evmVersion }}</v-col>
                </v-row>
                <v-divider class="my-4"></v-divider>
                <ContractCodeEditor :sources="contract.verification.sources" />
            </v-card-text>
        </v-card>

        <template v-if="displayConstructorArguments">
            <h4 class="section-title mb-3">Constructor Arguments</h4>
            <v-card class="info-section-card mb-6" elevation="0">
                <v-card-title>
                    <span class="text-caption">
                        <a :class="{ underlined: !formattedConstructorArguments }" @click="formattedConstructorArguments = true">Formatted</a> | <a :class="{ underlined: formattedConstructorArguments }" @click="formattedConstructorArguments = false">Raw</a>
                    </span>
                </v-card-title>
                <v-card-text>
                    <template v-if="formattedConstructorArguments">
                        <div v-for="(arg, idx) in decodedConstructorArguments" :key="idx" style="white-space: pre;">
                            <Formatted-Sol-Var :input="arg" :value="arg.value" />
                        </div>
                    </template>
                    <span v-else>{{ zeroXifiedConstructorArguments }}</span>
                </v-card-text>
            </v-card>
        </template>

        <template v-if="displayLibraries">
            <h4 class="section-title mb-3">Libraries</h4>
            <v-card class="info-section-card mb-6" elevation="0">
                <v-card-text>
                    <div v-for="(libraryName, idx) in Object.keys(contract.verification.libraries)" :key="idx">
                        {{ libraryName }} => {{ contract.verification.libraries[libraryName] }}
                    </div>
                </v-card-text>
            </v-card>
        </template>
    </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import FormattedSolVar from './FormattedSolVar.vue';
import ContractCodeEditor from './ContractCodeEditor.vue';
import * as ethers from '@armchain-ethersv6/ethers';

// Props
const props = defineProps({
    contract: {
        type: Object,
        required: true
    }
});

// Reactive state
const formattedConstructorArguments = ref(true);

// Methods
const copyAbi = () => {
    const webhookField = document.querySelector('#copyAbi');
    webhookField.setAttribute('type', 'text');
    webhookField.select();

    try {
        const copied = document.execCommand('copy');
        const message = copied ? 'ABI copied!' : `Couldn't copy ABI`;
        alert(message);
    } catch(error) {
        alert(`Couldn't copy ABI`);
    } finally {
        webhookField.setAttribute('type', 'hidden');
        window.getSelection().removeAllRanges();
    }
};

// Computed properties
const zeroXifiedConstructorArguments = computed(() => {
    return props.contract.verification.constructorArguments.startsWith('0x') ?
        props.contract.verification.constructorArguments :
        `0x${props.contract.verification.constructorArguments}`;
});

const decodedConstructorArguments = computed(() => {
    const iface = new ethers.Interface(props.contract.abi);
    const constructorInputs = iface.deploy.inputs;

    /*
        This won't handle well tuples in tuples, but hopefully it'll be good enough for now.
        I'd say that I'll improve later, but we all know it's probably never going to happen
    */
    const decodedInputs = ethers.AbiCoder.defaultAbiCoder().decode(iface.deploy.inputs.map(i => {
        if (i.type == 'tuple')
            return `tuple(${i.components.map(c => c.type).join(',')})`;
        else
            return i.type;
    }), zeroXifiedConstructorArguments.value);
    
    const decoded = [];
    for (let i = 0; i < decodedInputs.length; i++) {
        decoded.push({
            ...constructorInputs[i],
            value: decodedInputs[i]
        });
    }
    return decoded;
});

const displayConstructorArguments = computed(() => {
    return props.contract.verification && props.contract.verification.constructorArguments;
});

const displayLibraries = computed(() => {
    return props.contract.verification && props.contract.verification.libraries && Object.keys(props.contract.verification.libraries).length > 0;
});
</script>

<style scoped>
/* Verification Info Card */
.verification-info-card {
    background-color: var(--card-background) !important;
    border: 1px solid rgba(var(--v-border-color), 0.12);
    border-radius: 12px !important;
}

.v-theme--dark .verification-info-card {
    background-color: #1E1E1E !important;
}

.verification-badge {
    display: flex;
    align-items: center;
}

/* Section Titles */
.section-title {
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.01em;
}

/* Info Section Cards */
.info-section-card {
    background-color: rgba(var(--v-theme-surface), 0.5) !important;
    border: 1px solid rgba(var(--v-border-color), 0.08);
    border-radius: 8px !important;
}

.v-theme--dark .info-section-card {
    background-color: rgba(30, 30, 30, 0.5) !important;
}

.underlined {
    text-decoration: underline;
    cursor: pointer;
}
</style>
