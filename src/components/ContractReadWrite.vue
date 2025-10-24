<template>
    <div class="contract-rw-wrapper pa-6">
        <v-card class="options-card mb-4" elevation="0">
            <v-card-text>
                <Contract-Call-Options
                    :accounts="currentWorkspaceStore.accounts"
                    :loading="loading"
                    @senderSourceChanged="onSenderSourceChanged"
                    @callOptionChanged="onCallOptionChanged" />
            </v-card-text>
        </v-card>

        <v-card class="methods-card" elevation="0">
            <v-card-text>
                <template v-if="contract.abi">
                    <v-text-field
                        v-model="search"
                        prepend-inner-icon="mdi-magnify"
                        label="Filter methods"
                        density="compact"
                        hide-details
                        variant="outlined"
                        class="search-field"></v-text-field>

                    <v-divider class="my-4"></v-divider>

                    <v-row v-for="method in filteredMethods" :key="`${method.name}-${method.inputs?.map(i => i.type).join('-') || ''}`" class="pb-4">
                        <v-col cols="12">
                            <template v-if="forceTab === 'read'">
                                <Contract-Read-Method
                                    :contract="contract"
                                    :method="method" />
                            </template>
                            <template v-else>
                                <Contract-Write-Method
                                    :active="isConnectionReady"
                                    :contract="contract"
                                    :method="method"
                                    :options="callOptions"
                                    :senderMode="senderMode" />
                            </template>
                        </v-col>
                    </v-row>
                </template>
                <template v-else>
                    <div class="empty-state text-center pa-4">
                        Verify the contract source code <a href="#code" class="code-link">here</a>.
                    </div>
                </template>
            </v-card-text>
        </v-card>
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';

import ContractCallOptions from './ContractCallOptions.vue';
import ContractReadMethod from './ContractReadMethod.vue';
import ContractWriteMethod from './ContractWriteMethod.vue';

import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';
import { useWalletStore } from '../stores/walletStore';

const props = defineProps({
    contract: {
        type: Object,
        required: true
    },
    forceTab: {
        type: String,
        default: 'read'
    }
});

const currentWorkspaceStore = useCurrentWorkspaceStore();
const walletStore = useWalletStore();

const loading = ref(false);
const search = ref('');
const senderMode = ref(null);
const callOptions = ref({});

const emit = defineEmits(['update-filtered-counts']);

const onSenderSourceChanged = (senderSource) => {
    senderMode.value = senderSource;
};

const onCallOptionChanged = (option) => {
    callOptions.value = option;
};

const isConnectionReady = computed(() => {
    return senderMode.value == 'metamask' && !!walletStore.connectedAddress ||
        senderMode.value == 'accounts' && !!callOptions.value.from;
});

const readMethods = computed(() => {
    if (!props.contract?.abi) return [];

    return props.contract.abi
        .filter(member => {
            if (member.type !== 'function') return false;
            return member.stateMutability === 'view' || 
                   member.stateMutability === 'pure' || 
                   member.constant;
        });
});

const writeMethods = computed(() => {
    if (!props.contract?.abi) return [];

    return props.contract.abi
        .filter(member => {
            if (member.type !== 'function') return false;
            return member.stateMutability === 'nonpayable' || 
                   member.stateMutability === 'payable' ||
                   (!member.constant && !member.stateMutability);
        });
});

const contractMethods = computed(() => {
    return props.forceTab === 'read' ? readMethods.value : writeMethods.value;
});

const filteredReadCount = computed(() => {
    if (!search.value) return 0;
    const searchLower = search.value.toLowerCase();
    return readMethods.value.filter(method => 
        method.name.toLowerCase().includes(searchLower)
    ).length;
});

const filteredWriteCount = computed(() => {
    if (!search.value) return 0;
    const searchLower = search.value.toLowerCase();
    return writeMethods.value.filter(method => 
        method.name.toLowerCase().includes(searchLower)
    ).length;
});

// Watch for changes in filtered counts and emit them
watch([filteredReadCount, filteredWriteCount, search], () => {
    emit('update-filtered-counts', {
        read: search.value ? filteredReadCount.value : readMethods.value.length,
        write: search.value ? filteredWriteCount.value : writeMethods.value.length
    });
}, { immediate: true });

const filteredMethods = computed(() => {
    if (!search.value) return contractMethods.value;
    
    const searchLower = search.value.toLowerCase();
    return contractMethods.value.filter(method => 
        method.name.toLowerCase().includes(searchLower)
    );
});
</script>

<style scoped>
/* Cards */
.options-card,
.methods-card {
    background-color: rgba(var(--v-theme-surface), 0.5) !important;
    border: 1px solid rgba(var(--v-border-color), 0.08);
    border-radius: 8px !important;
}

.v-theme--dark .options-card,
.v-theme--dark .methods-card {
    background-color: rgba(30, 30, 30, 0.5) !important;
}

/* Search Field */
.search-field :deep(.v-field) {
    border-radius: 8px;
    background-color: var(--card-background) !important;
}

.v-theme--dark .search-field :deep(.v-field) {
    background-color: #1E1E1E !important;
}

/* Empty State */
.empty-state {
    color: var(--text-secondary);
}

.code-link {
    color: rgb(var(--v-theme-primary));
    text-decoration: none;
    font-weight: 600;
    transition: opacity 0.2s ease;
}

.code-link:hover {
    opacity: 0.8;
}

/* Mobile Responsive */
@media (max-width: 600px) {
    .contract-rw-wrapper {
        padding: 16px !important;
    }
}
</style> 