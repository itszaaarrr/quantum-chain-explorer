<template>
    <v-container fluid class="blocks-page">
        <!-- Page Header -->
        <div class="page-header mb-6">
            <div class="d-flex align-center mb-2">
                <v-icon size="28" color="primary" class="mr-3">mdi-cube-outline</v-icon>
                <h1 class="page-title">Blocks</h1>
            </div>
            <p class="page-subtitle">View all blocks mined on the network</p>
        </div>

        <!-- Stats Section -->
        <v-row class="mb-6">
            <v-col cols="12" sm="6" lg="4">
                <Stat-Number 
                    :raw="true" 
                    :title="'Network Utilization (24h)'" 
                    :value="networkUtilization" 
                    :loading="loadingNetworkUtilization"
                    icon="mdi-chart-line"
                />
            </v-col>
            <v-col cols="12" sm="6" lg="4">
                <Stat-Number 
                    :title="'Total Gas Used (24h)'" 
                    :value="totalGasUsed" 
                    :loading="loadingTotalGasUsed"
                    icon="mdi-gas-station"
                />
            </v-col>
            <v-col cols="12" sm="6" lg="4">
                <Stat-Number 
                    :raw="true" 
                    :title="'Burnt Fees (24h)'" 
                    :value="burntFees" 
                    :loading="loadingBurntFees"
                    icon="mdi-fire"
                />
            </v-col>
        </v-row>

        <!-- Blocks List Card -->
        <v-card class="blocks-card" elevation="0">
            <v-card-title class="card-header">
                <div class="card-title-wrapper">
                    <v-icon size="20" class="mr-2" color="primary">mdi-format-list-bulleted</v-icon>
                    <span class="card-title-text">All Blocks</span>
                </div>
            </v-card-title>
            <v-divider></v-divider>
            <v-card-text class="pa-4">
                <Block-List />
            </v-card-text>
        </v-card>
    </v-container>
</template>

<script setup>
import BlockList from './BlockList.vue';
import StatNumber from './StatNumber.vue';
import { ref, onMounted, inject } from 'vue';
import { displayPercentage } from '../lib/utils';
import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';

defineOptions({
    name: 'Blocks'
});

const $server = inject('$server');
const $fromWei = inject('$fromWei');

const currentWorkspaceStore = useCurrentWorkspaceStore();

const networkUtilization = ref(null);
const totalGasUsed = ref(null);
const burntFees = ref(null);
const loadingNetworkUtilization = ref(true);
const loadingTotalGasUsed = ref(true);
const loadingBurntFees = ref(true);

onMounted(() => {
    $server.getLast24hGasUtilisationRatio()
        .then(({ data: { gasUtilisationRatio24h } }) => networkUtilization.value = displayPercentage(gasUtilisationRatio24h) || '0%')
        .finally(() => loadingNetworkUtilization.value = false);

    $server.getLast24hTotalGasUsed()
        .then(({ data }) => totalGasUsed.value = data.totalGasUsed || 0)
        .finally(() => loadingTotalGasUsed.value = false);

    $server.getLast24hBurntFees()
        .then(({ data }) => burntFees.value = $fromWei(data.burntFees || 0, 'ether', currentWorkspaceStore.chain.token, false, 4))
        .finally(() => loadingBurntFees.value = false);
});
</script>

<style scoped>
.blocks-page {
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

/* Blocks Card */
.blocks-card {
    background: rgba(255, 255, 255, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(var(--v-border-color), 0.18);
    border-radius: 16px !important;
    overflow: hidden;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
}

.v-theme--dark .blocks-card {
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
    .blocks-page {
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
