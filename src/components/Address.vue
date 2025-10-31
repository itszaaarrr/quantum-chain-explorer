<template>
    <v-container v-if="loadingContract" fluid>
        <v-skeleton-loader
            type="text"
            max-width="600"
            class="mb-4"
        />
        <v-divider class="my-4"></v-divider>
        
        <!-- Skeleton for AddressHeader -->
        <v-row class="mb-6">
            <v-col cols="12" sm="6" md="3">
                <v-skeleton-loader type="card" height="100" />
            </v-col>
            <v-col cols="12" sm="6" md="3">
                <v-skeleton-loader type="card" height="100" />
            </v-col>
            <v-col cols="12" sm="6" md="3">
                <v-skeleton-loader type="card" height="100" />
            </v-col>
            <v-col cols="12" sm="6" md="3">
                <v-skeleton-loader type="card" height="100" />
            </v-col>
        </v-row>

        <!-- Skeleton for tab chips -->
        <v-skeleton-loader
            type="chip"
            class="mb-4"
        />

        <!-- Skeleton for main content area -->
        <v-card>
            <v-card-text>
                <v-skeleton-loader
                    type="table-heading, divider, table-row-divider, table-row, table-row, table-row"
                />
            </v-card-text>
        </v-card>
    </v-container>
    <v-container v-else fluid class="address-detail-page px-4">
        <div class="page-header mb-6">
            <h1 class="page-title">
                {{ contract ? 'Contract' : 'Address' }}
            </h1>
            <div class="address-hash mt-2">{{ address }}</div>
        </div>
        
        <AddressHeader
            :loading-balance="loadingBalance"
            :loading-stats="loadingStats"
            :balance="balance"
            :contract="contract"
            :address-transaction-stats="addressTransactionStats"
            class="mb-6"
        />

        <div class="tabs-wrapper mb-4">
            <BaseChipGroup v-model="activeTab" mandatory class="custom-tabs">
                <v-chip value="transactions" :class="{ 'active-tab': activeTab === 'transactions' }">
                    Transactions 
                    <template v-if="!loadingStats">({{ totalTransactions }})</template>
                </v-chip>
                <v-chip v-if="currentWorkspaceStore.tracing" value="internaltx" :class="{ 'active-tab': activeTab === 'internaltx' }">
                    Internal Transactions
                    <template v-if="!loadingStats">({{ addressTransactionStats.internalTransactionCount }})</template>
                </v-chip>
                <v-chip value="tokentxns" :class="{ 'active-tab': activeTab === 'tokentxns' }">
                    Token Transfers 
                    <template v-if="!loadingStats">({{ totalTokenTransfers }})</template>
                </v-chip>
                <v-chip value="code" v-if="contract" :class="{ 'active-tab': activeTab === 'code' }">
                    <v-icon v-if="contract.verification?.id" class="mr-1" color="success" icon="mdi-check-circle" size="small"></v-icon>
                    Contract
                </v-chip>
                <v-chip value="events" v-if="contract" :class="{ 'active-tab': activeTab === 'events' }">
                    Events
                    <template v-if="!loadingStats">({{ contract.logCount }})</template>
                </v-chip>
                <v-chip value="analytics" :class="{ 'active-tab': activeTab === 'analytics' }">Analytics</v-chip>
                <v-chip value="assets" :class="{ 'active-tab': activeTab === 'assets' }">Assets</v-chip>
            </BaseChipGroup>
        </div>

        <div v-if="activeTab === 'transactions'">
            <v-card class="content-card" elevation="0">
                <v-card-text class="pa-0">
                    <Address-Transactions-List :address="address" :key="address" />
                </v-card-text>
            </v-card>
        </div>

        <div v-if="activeTab === 'internaltx'">
            <v-card class="content-card" elevation="0">
                <v-card-text class="pa-0">
                    <AddressTraceSteps :address="address" :key="address" />
                </v-card-text>
            </v-card>
        </div>

        <div v-if="activeTab === 'tokentxns'">
            <v-card class="content-card" elevation="0">
                <v-card-text class="pa-0">
                    <Address-Token-Transfers
                        :address="address"
                        :key="address" 
                        :erc20-count="patternCount.erc20"
                        :erc721-count="patternCount.erc721"
                        :erc1155-count="patternCount.erc1155"
                    />
                </v-card-text>
            </v-card>
        </div>

        <div v-if="activeTab === 'assets'">
            <v-card class="content-card" elevation="0">
                <v-card-text class="pa-0">
                    <Address-Assets :address="address" :key="address" />
                </v-card-text>
            </v-card>
        </div>

        <div v-if="activeTab === 'analytics'">
            <AddressAnalytics :address="address" />
        </div>

        <template v-if="contract">
            <div v-if="activeTab === 'code'">
                <Contract-Details v-if="contract" :contract="contract" :key="address" />
            </div>

            <div v-if="activeTab === 'events'">
                <v-card class="content-card" elevation="0">
                    <v-card-text class="pa-0">
                        <Contract-Logs :address="address" :key="address" />
                    </v-card-text>
                </v-card>
            </div>
        </template>
    </v-container>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, inject } from 'vue';
import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';

import { formatNumber } from '../lib/utils';

import BaseChipGroup from './base/BaseChipGroup.vue'
import AddressHeader from './AddressHeader.vue';
import AddressTransactionsList from './AddressTransactionsList.vue';
import AddressTokenTransfers from './AddressTokenTransfers.vue';
import AddressTraceSteps from './AddressTraceSteps.vue';
import ContractDetails from './ContractDetails.vue';
import ContractLogs from './ContractLogs.vue';
import AddressAssets from './AddressAssets.vue';
import AddressAnalytics from './AddressAnalytics.vue';

// Props
const props = defineProps(['address']);

// Injected services
const server = inject('$server');

// Store
const currentWorkspaceStore = useCurrentWorkspaceStore();

// Reactive state
const balance = ref(0);
const loadingBalance = ref(true);
const loadingContract = ref(true);
const loadingStats = ref(true);
const contract = ref(null);
const addressTransactionStats = ref({});
const activeTab = ref('transactions');

const totalTransactions = computed(() => {
    if (!addressTransactionStats.value.transactionCount) return 0;
    return formatNumber(addressTransactionStats.value.transactionCount, { short: true });
});

const totalTokenTransfers = computed(() => {
    if (!addressTransactionStats.value.tokenTransferCount) return 0;
    return formatNumber(addressTransactionStats.value.tokenTransferCount, { short: true });
});

const patternCount = computed(() => {
    return {
        erc20: addressTransactionStats.value.erc20TransferCount || 0,
        erc721: addressTransactionStats.value.erc721TransferCount || 0,
        erc1155: addressTransactionStats.value.erc1155TransferCount || 0
    }
});

const updateTabFromHash = () => {
    const hash = window.location.hash.substring(1);
    const validTabs = ['transactions', 'internaltx', 'tokentxns', 'interactions', 'events', 'analytics'];
    
    if (hash.startsWith('asset')) {
        activeTab.value = 'assets';
    } else if (hash === 'code' || hash === 'readContract' || hash === 'writeContract') {
        activeTab.value = 'code';
        // Pass the specific tab to ContractDetails via URL hash
        window.location.hash = hash;
    } else if (validTabs.includes(hash)) {
        activeTab.value = hash;
    } else {
        activeTab.value = 'transactions';
    }
};

// Methods
const loadContractData = (address) => {
    server.getContract(address)
        .then(({ data }) => contract.value = data)
        .catch(console.log)
        .finally(() => loadingContract.value = false);

    server.getAddressStats(address)
        .then(({ data }) => addressTransactionStats.value = data || {})
        .catch(console.log)
        .finally(() => loadingStats.value = false);
};

// Lifecycle hooks
onMounted(() => {
    // Initialize default tab if none is set
    updateTabFromHash();
    
    // Add event listener for hash changes
    window.addEventListener('hashchange', updateTabFromHash);
    
    server.getNativeTokenBalance(props.address)
        .then(({ data: { balance: balanceValue }}) => balance.value = balanceValue || 0)
        .finally(() => loadingBalance.value = false);
});

onBeforeUnmount(() => {
    // Clean up event listener
    window.removeEventListener('hashchange', updateTabFromHash);
});

// Watchers
watch(() => props.address, (address) => {
    loadContractData(address);
}, { immediate: true });

// Watch for tab changes to update the URL hash
watch(() => activeTab.value, (newTab) => {
    const currentHash = window.location.hash.substring(1);
    if (newTab === 'assets') {
        if (!['asset-tokens', 'asset-nft'].includes(currentHash)) {
            window.location.hash = 'asset-tokens';
        }
    } else if (newTab === 'code') {
        // Don't override readContract/writeContract hashes
        if (!['readContract', 'writeContract', 'code'].includes(currentHash)) {
            window.location.hash = 'code';
        }
    } else if (currentHash !== newTab) {
        window.location.hash = newTab;
    }
});
</script>

<style scoped>
.address-detail-page {
    max-width: 1400px;
    margin: 0 auto;
    padding-top: 32px;
    padding-bottom: 60px;
}

/* Page Header */
.page-header {
    margin-bottom: 24px;
}

.page-title {
    font-size: 1.75rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.02em;
}

.address-hash {
    font-family: 'Courier New', monospace;
    font-size: 0.875rem;
    color: var(--text-secondary);
    word-break: break-all;
}

/* Tabs */
.tabs-wrapper {
    border-bottom: 1px solid rgba(var(--v-border-color), 0.12);
}

.custom-tabs {
    margin-bottom: -1px;
}

.custom-tabs :deep(.v-chip) {
    border-radius: 8px 8px 0 0 !important;
    background: transparent !important;
    color: var(--text-secondary) !important;
    font-weight: 600;
    font-size: 0.875rem;
    padding: 8px 16px;
    height: 40px;
    transition: all 0.2s ease;
}

.custom-tabs :deep(.v-chip:hover) {
    color: rgb(var(--v-theme-primary)) !important;
}

.custom-tabs :deep(.v-chip.active-tab) {
    color: rgb(var(--v-theme-primary)) !important;
    border-bottom: 2px solid rgb(var(--v-theme-primary));
}

/* Content Cards */
.content-card {
    background: rgba(255, 255, 255, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(var(--v-border-color), 0.18);
    border-radius: 16px !important;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
}

.v-theme--dark .content-card {
    background: rgba(30, 30, 30, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
}

/* Mobile Responsive */
@media (max-width: 600px) {
    .address-detail-page {
        padding-top: 16px;
    }
    
    .page-title {
        font-size: 1.5rem;
    }
    
    .address-hash {
        font-size: 0.75rem;
    }
    
    .custom-tabs :deep(.v-chip) {
        font-size: 0.75rem;
        padding: 6px 12px;
        height: 36px;
    }
}
</style>
