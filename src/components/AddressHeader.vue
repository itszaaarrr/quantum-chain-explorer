<template>
    <v-row class="mb-1 align-stretch">
        <v-col cols="12" sm="6" lg="4">
            <v-card :loading="loadingBalance" class="info-card h-100" elevation="0">
                <v-card-text class="d-flex flex-column ga-3 pa-6">
                    <h3 class="card-section-title">Overview</h3>

                    <span v-if="contract && contract.name">
                        <h4 class="info-label">Contract Name</h4>
                        <div class="info-value">{{ contract.name }}</div>
                    </span>

                    <span>
                        <h4 class="info-label">{{ currentWorkspaceStore.chain.token }} Balance</h4>
                        <div class="info-value">{{ fromWei(balance, 'ether', currentWorkspaceStore.chain.token) }}</div>
                    </span>
                </v-card-text>
            </v-card>
        </v-col>
        <v-col cols="12" sm="6" lg="4">
            <v-card :loading="loadingStats" class="info-card h-100" elevation="0">
                <v-card-text class="d-flex flex-column ga-4 pa-6">
                    <h3 class="card-section-title">More Info</h3>

                    <template v-if="contract">
                        <div>
                            <h4 class="info-label">Contract Creator</h4>
                            <div class="info-value" v-if="contract.creationTransaction">
                                <Hash-Link :type="'address'" :hash="contract.creationTransaction.from" /> at txn <Hash-Link :type="'transaction'" :hash="contract.creationTransaction.hash" />
                            </div>
                            <div class="info-value text-medium-emphasis" v-else>N/A (creation transaction not indexed)</div>
                        </div>

                        <div v-if="contract.tokenName || contract.tokenSymbol">
                            <h4 class="info-label">Token Tracker</h4>
                            <div class="info-value">
                                <router-link class="info-link" :to="`/token/${contract.address}`">
                                    {{ contract.tokenName || contract.name || contract.address }} <span v-if="contract.tokenSymbol" class="text-caption text-medium-emphasis">({{ contract.tokenSymbol }})</span>
                                </router-link>
                            </div>
                        </div>
                    </template>
                    <template v-else>
                        <div>
                            <h4 class="info-label">Transactions</h4>
                            <div class="info-value">Latest:
                            <span class="font-weight-medium mr-3">
                                <router-link v-if="addressTransactionStats.lastTransactionHash" class="info-link" :to="`/transaction/${addressTransactionStats.lastTransactionHash}`">
                                    {{ dt.fromNow(addressTransactionStats.lastTransactionTimestamp) }}
                                    <sup><v-icon size="x-small" icon="mdi-arrow-top-right"></v-icon></sup>
                                </router-link>
                                <span v-else>N/A</span>
                            </span>
                            First:
                            <span class="font-weight-medium">
                                <router-link v-if="addressTransactionStats.firstTransactionHash" class="info-link" :to="`/transaction/${addressTransactionStats.firstTransactionHash}`">
                                    {{ dt.fromNow(addressTransactionStats.firstTransactionTimestamp) }}
                                    <sup><v-icon size="x-small" icon="mdi-arrow-top-right"></v-icon></sup>
                                </router-link>
                                <span v-else>N/A</span>
                            </span>
                            </div>
                        </div>
                    </template>
                </v-card-text>
            </v-card>
        </v-col>
    </v-row>
</template>

<script setup>
import { inject } from 'vue';
import HashLink from './HashLink.vue';

import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';

const currentWorkspaceStore = useCurrentWorkspaceStore();

const dt = inject('$dt');
const fromWei = inject('$fromWei');

defineProps({
    loadingBalance: {
        type: Boolean,
        required: true
    },
    loadingStats: {
        type: Boolean,
        required: true
    },
    balance: {
        type: [String, Number],
        required: true
    },
    contract: {
        type: Object,
        default: null
    },
    addressTransactionStats: {
        type: Object,
        default: () => ({})
    }
});
</script>

<style scoped>
/* Info Cards */
.info-card {
    background-color: var(--card-background) !important;
    border: 1px solid rgba(var(--v-border-color), 0.12);
    border-radius: 12px !important;
    transition: box-shadow 0.2s ease;
}

.v-theme--dark .info-card {
    background-color: #1E1E1E !important;
}

.info-card:hover {
    box-shadow: 0 4px 12px rgba(var(--v-theme-primary), 0.08) !important;
}

/* Card Titles */
.card-section-title {
    font-size: 1rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.01em;
    margin-bottom: 4px;
}

/* Info Labels & Values */
.info-label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--text-secondary);
    margin-bottom: 4px;
}

.info-value {
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--text-primary);
    line-height: 1.5;
}

.info-link {
    color: rgb(var(--v-theme-primary));
    text-decoration: none;
    font-weight: 600;
    transition: opacity 0.2s ease;
}

.info-link:hover {
    opacity: 0.8;
}

/* Mobile Responsive */
@media (max-width: 600px) {
    .info-card :deep(.v-card-text) {
        padding: 16px !important;
    }
    
    .card-section-title {
        font-size: 0.9375rem;
    }
}
</style> 
