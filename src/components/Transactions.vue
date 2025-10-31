<template>
    <v-container fluid class="transactions-page">
        <!-- Page Header -->
        <div class="page-header mb-6">
            <div class="d-flex align-center mb-2">
                <v-icon size="28" color="primary" class="mr-3">mdi-swap-horizontal</v-icon>
                <h1 class="page-title">Transactions</h1>
            </div>
            <p class="page-subtitle">View all transactions on the network</p>
        </div>

        <!-- Stats Section -->
        <v-row class="mb-6">
            <v-col cols="12" sm="6" lg="4">
                <Stat-Number 
                    :title="'Transactions (24h)'" 
                    :value="txCount24h" 
                    :loading="txCount24hLoading"
                    icon="mdi-counter"
                />
            </v-col>
            <v-col cols="12" sm="6" lg="4">
                <Stat-Number 
                    :raw="true" 
                    :title="'Network Transactions Fees (24h)'" 
                    :value="networkTxFees24h" 
                    :loading="networkTxFees24hLoading"
                    icon="mdi-currency-usd"
                />
            </v-col>
            <v-col cols="12" sm="6" lg="4">
                <Stat-Number 
                    :raw="true" 
                    :title="'Avg Transaction Fee (24h)'" 
                    :value="avgTxFee24h" 
                    :loading="avgTxFee24hLoading"
                    icon="mdi-chart-box-outline"
                />
            </v-col>
        </v-row>

        <!-- Transactions List Card -->
        <v-card class="transactions-card" elevation="0">
            <v-card-title class="card-header">
                <div class="card-title-wrapper">
                    <v-icon size="20" class="mr-2" color="primary">mdi-format-list-bulleted</v-icon>
                    <span class="card-title-text">All Transactions</span>
                </div>
            </v-card-title>
            <v-divider></v-divider>
            <v-card-text class="pa-4">
                <Transactions-List></Transactions-List>
            </v-card-text>
        </v-card>
    </v-container>
</template>

<script setup>
import { DateTime } from 'luxon';
import TransactionsList from './TransactionsList.vue';
import { useCurrentWorkspaceStore } from '@/stores/currentWorkspace';
import StatNumber from './StatNumber.vue';
import { ref, onMounted, inject } from 'vue';

const currentWorkspaceStore = useCurrentWorkspaceStore();

// Inject the $server plugin and $fromWei directive
const $server = inject('$server');
const $fromWei = inject('$fromWei');

// Refs for transaction count
const txCount24h = ref(0);
const txCount24hLoading = ref(true);

// Refs for network transaction fees
const networkTxFees24h = ref(0);
const networkTxFees24hLoading = ref(true);

// Refs for average transaction fee
const avgTxFee24h = ref(0);
const avgTxFee24hLoading = ref(true);

// Function to fetch transaction count for the last 24h
const fetchTxCount24h = () => {
    txCount24hLoading.value = true;
    return $server.getTxCount24h()
        .then(response => txCount24h.value = response.data.count || 0)
        .catch(() => txCount24h.value = '-')
        .finally(() => txCount24hLoading.value = false);
};

// Function to fetch network transaction fees for the last 24h
const fetchNetworkTxFees24h = () => {
    networkTxFees24hLoading.value = true;
    
    // Calculate 24h ago timestamp
    const now = DateTime.now().toISO();
    const oneDayAgo = DateTime.now().minus({ days: 1 }).toISO();
    
    // Use getTransactionVolume which provides fee data
    return $server.getLast24hTransactionFee()
        .then(({ data: { transactionFee24h} }) => networkTxFees24h.value = transactionFee24h ? $fromWei(transactionFee24h, 'ether', currentWorkspaceStore.chain.token, false, 4) : '-')
        .catch(() => networkTxFees24h.value = '-')
        .finally(() => networkTxFees24hLoading.value = false);
};

// Function to fetch average transaction fee for the last 24h
const fetchAvgTxFee24h = () => {
    avgTxFee24hLoading.value = true;
    
    // Calculate 24h ago timestamp
    const now = DateTime.now().toISO();
    const oneDayAgo = DateTime.now().minus({ days: 1 }).toISO();
    
    // Use the getAverageTransactionFee method available in server.js
    return $server.getLast24hAverageTransactionFee()
        .then(({ data: { avgTransactionFee24h} }) => avgTxFee24h.value = avgTransactionFee24h ? $fromWei(avgTransactionFee24h, 'ether', currentWorkspaceStore.chain.token, false, 4) : '-')
        .catch(() => avgTxFee24h.value = '-')
        .finally(() => avgTxFee24hLoading.value = false);
};

onMounted(() => {
    // Fetch all data in parallel
    Promise.all([
        fetchTxCount24h(),
        fetchNetworkTxFees24h(),
        fetchAvgTxFee24h()
    ]);
});
</script>

<style scoped>
.transactions-page {
    max-width: 1400px;
    padding-top: 2rem;
    padding-bottom: 4rem;
}

/* Page Header */
.page-header {
    padding: 0 8px;
}

.page-title {
    font-size: 2rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.02em;
    margin: 0;
}

.page-subtitle {
    font-size: 0.9375rem;
    color: var(--text-secondary);
    font-weight: 400;
    margin: 0;
    padding-left: 44px;
}

/* Transactions Card */
.transactions-card {
    background: rgba(255, 255, 255, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(var(--v-border-color), 0.18);
    border-radius: 16px !important;
    overflow: hidden;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
}

.v-theme--dark .transactions-card {
    background: rgba(30, 30, 30, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
}

.card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 24px !important;
}

.card-title-wrapper {
    display: flex;
    align-items: center;
}

.card-title-text {
    font-size: 1rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.01em;
}

/* Mobile Responsive */
@media (max-width: 960px) {
    .transactions-page {
        padding-top: 1.5rem;
    }
    
    .page-title {
        font-size: 1.75rem;
    }
}

@media (max-width: 600px) {
    .page-title {
        font-size: 1.5rem;
    }
    
    .page-subtitle {
        font-size: 0.875rem;
        padding-left: 36px;
    }
    
    .card-header {
        padding: 16px !important;
    }
}
</style>
