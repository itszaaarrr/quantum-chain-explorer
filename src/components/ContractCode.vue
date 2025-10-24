<template>
    <div class="contract-code-wrapper pa-6">
        <v-alert class="mb-4" v-if="justVerified" text density="compact" type="success">Contract has been verified successfully!</v-alert>
        
        <v-card v-if="loading" class="code-section-card" elevation="0">
            <v-card-text>
                <v-skeleton-loader class="col-4" type="list-item-three-line"></v-skeleton-loader>
            </v-card-text>
        </v-card>
        
        <template v-else>
            <template v-if="explorerStore.id">
                <Contract-Verification-Info v-if="!!verificationData" :contract="{ ...props.contract, verification: verificationData }" class="mb-4" />
                <Contract-Verification @contractVerified="onContractVerified" v-else :address="props.contract.address" class="mb-4" />
            </template>

            <template v-if="props.contract.abi">
                <div class="code-section mb-6">
                    <h4 class="section-title mb-3">ABI</h4>
                    <v-card class="code-section-card" elevation="0">
                        <v-card-text class="code-content">
                            <Expandable-Text :pre="true" :maxChars="100" :text="JSON.stringify(props.contract.abi, null, 2)" />
                        </v-card-text>
                    </v-card>
                </div>
            </template>

            <template v-if="props.contract.bytecode">
                <div class="code-section mb-6">
                    <h4 class="section-title mb-3">Bytecode</h4>
                    <v-card class="code-section-card" elevation="0">
                        <v-card-text class="code-content">
                            <Expandable-Text :pre="true" :maxChars="400" :text="props.contract.bytecode" />
                        </v-card-text>
                    </v-card>
                </div>
            </template>
            <template v-else>
                <div class="code-section mb-6">
                    <h4 class="section-title mb-3">Bytecode</h4>
                    <v-card class="code-section-card empty-state" elevation="0">
                        <v-card-text>   
                            No bytecode for this contract. Redeploy to upload it.
                        </v-card-text>
                    </v-card>
                </div>
            </template>

            <template v-if="highlightedAsm">
                <div class="code-section">
                    <h4 class="section-title mb-3">Assembly</h4>
                    <v-card class="code-section-card" elevation="0">
                        <v-card-text class="code-content">
                            <div v-if="highlightedAsm" class="hljs" v-html="highlightedAsm"></div>
                            <span v-else>No assembly for this contract. Redeploy to upload it.</span>
                        </v-card-text>
                    </v-card>
                </div>
            </template>
            <template v-else>
                <div class="code-section">
                    <h4 class="section-title mb-3">Assembly</h4>
                    <v-card class="code-section-card empty-state" elevation="0">
                        <v-card-text>
                            No assembly for this contract. Redeploy to upload it.
                        </v-card-text>
                    </v-card>
                </div>
            </template>
        </template>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import 'highlight.js/styles/vs2015.css';
import hljs from 'highlight.js';
import { useExplorerStore } from '../stores/explorer';
import ContractVerification from './ContractVerification.vue';
import ContractVerificationInfo from './ContractVerificationInfo.vue';
import ExpandableText from './ExpandableText.vue';

const props = defineProps({
    contract: {
        type: Object,
        required: true
    }
});

const loading = ref(false);
const verificationData = ref(null);
const justVerified = ref(false);

const explorerStore = useExplorerStore();

onMounted(() => {
    verificationData.value = props.contract.verification;
});

const onContractVerified = (newVerificationData) => {
    if (!newVerificationData) return;
    
    verificationData.value = newVerificationData;
    justVerified.value = true;
};

const highlightedAsm = computed(() => {
    return props.contract.asm && hljs.highlight(props.contract.asm, { language: 'x86asm' }).code;
});
</script>

<style scoped>
/* Section Titles */
.section-title {
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.01em;
}

/* Code Section Cards */
.code-section-card {
    background-color: rgba(var(--v-theme-surface), 0.5) !important;
    border: 1px solid rgba(var(--v-border-color), 0.08);
    border-radius: 8px !important;
}

.v-theme--dark .code-section-card {
    background-color: rgba(30, 30, 30, 0.5) !important;
}

.code-content {
    font-family: 'Courier New', monospace;
    font-size: 0.8125rem;
    color: var(--text-secondary);
}

.empty-state {
    text-align: center;
    color: var(--text-secondary);
}

/* Highlight.js Code Display */
.hljs {
    border: 1px solid rgba(var(--v-border-color), 0.12);
    border-radius: 4px;
    padding: 16px;
    white-space: pre;
    font-family: 'Courier New', monospace;
    line-height: 1.5;
    overflow-x: auto;
    font-weight: 500;
    text-transform: uppercase;
    max-height: 50vh;
    background-color: rgba(var(--v-theme-surface), 0.3) !important;
}

.v-theme--dark .hljs {
    background-color: rgba(0, 0, 0, 0.3) !important;
}

/* Mobile Responsive */
@media (max-width: 600px) {
    .contract-code-wrapper {
        padding: 16px !important;
    }
}
</style>
