<template>
    <div class="overview">
        <!-- Hero Section with Search -->
        <div class="hero-section">
            <div class="hero-gradient"></div>
            <v-container class="hero-content">
                <div class="hero-text-wrapper">
                    <h1 class="hero-title">{{ explorerStore.name || 'Armchain' }} Explorer</h1>
                </div>
                <div class="search-wrapper">
                    <SearchBar />
                </div>
            </v-container>
        </div>

        <!-- Quick Stats Bar -->
        <v-container fluid class="quick-stats-container">
            <v-row class="quick-stats-row">
                <v-col cols="6" sm="3" class="stat-col">
                    <div class="quick-stat-item">
                        <v-icon size="20" color="primary" class="stat-icon">mdi-cube-outline</v-icon>
                        <div class="stat-content">
                            <div class="stat-label">Latest Block</div>
                            <div class="stat-value">{{ formattedBlockNumber }}</div>
                        </div>
                    </div>
                </v-col>
                <v-col cols="6" sm="3" class="stat-col">
                    <div class="quick-stat-item">
                        <v-icon size="20" color="primary" class="stat-icon">mdi-gas-station</v-icon>
                        <div class="stat-content">
                            <div class="stat-label">Gas Price</div>
                            <div class="stat-value">{{ formattedGasPrice }}</div>
                        </div>
                    </div>
                </v-col>
                <v-col cols="6" sm="3" class="stat-col">
                    <div class="quick-stat-item">
                        <v-icon size="20" color="primary" class="stat-icon">mdi-clock-outline</v-icon>
                        <div class="stat-content">
                            <div class="stat-label">Avg Block Time</div>
                            <div class="stat-value">{{ avgBlockTime }}</div>
                        </div>
                    </div>
                </v-col>
                <v-col cols="6" sm="3" class="stat-col">
                    <div class="quick-stat-item">
                        <v-icon size="20" color="success" class="stat-icon">mdi-check-circle-outline</v-icon>
                        <div class="stat-content">
                            <div class="stat-label">Status</div>
                            <div class="stat-value stat-value-success">Active</div>
                        </div>
                    </div>
                </v-col>
            </v-row>
        </v-container>

        <!-- Main Content -->
        <v-container fluid class="content-container px-4">
            <!-- Stats and Charts Row -->
            <v-row class="align-stretch mb-4">
                <v-col cols="12" lg="8">
                    <OverviewCharts />
                </v-col>
                <v-col cols="12" lg="4">
                    <OverviewStats />
                </v-col>
            </v-row>

            <!-- Latest Activity Section Title -->
            <div class="section-header mb-4">
                <h2 class="section-title">Latest Activity</h2>
                <p class="section-subtitle">Real-time updates of blocks and transactions</p>
            </div>

            <!-- Blocks and Transactions Row -->
            <v-row>
                <v-col cols="12" lg="6">
                    <v-card class="data-card" elevation="0">
                        <v-card-title class="card-header">
                            <div class="card-title-wrapper">
                                <v-icon size="20" class="mr-2" color="primary">mdi-cube-outline</v-icon>
                                <span class="card-title">Latest Blocks</span>
                            </div>
                            <v-btn 
                                :to="'/blocks'" 
                                variant="text" 
                                size="small" 
                                color="primary"
                                class="view-all-btn">
                                View All
                                <v-icon size="16" class="ml-1">mdi-arrow-right</v-icon>
                            </v-btn>
                        </v-card-title>
                        <v-divider></v-divider>
                        <Block-List :dense="true" class="px-4 pb-4" />
                    </v-card>
                </v-col>

                <v-col cols="12" lg="6">
                    <v-card class="data-card" elevation="0">
                        <v-card-title class="card-header">
                            <div class="card-title-wrapper">
                                <v-icon size="20" class="mr-2" color="primary">mdi-swap-horizontal</v-icon>
                                <span class="card-title">Latest Transactions</span>
                            </div>
                            <v-btn 
                                :to="'/transactions'" 
                                variant="text" 
                                size="small" 
                                color="primary"
                                class="view-all-btn">
                                View All
                                <v-icon size="16" class="ml-1">mdi-arrow-right</v-icon>
                            </v-btn>
                        </v-card-title>
                        <v-divider></v-divider>
                        <Transactions-List :dense="true" class="px-4 pb-4" />
                    </v-card>
                </v-col>
            </v-row>
        </v-container>
    </div>
</template>

<script setup>
import { onMounted, computed, inject } from 'vue';
import { useExplorerStore } from '../stores/explorer';
import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';

import TransactionsList from './TransactionsList.vue';
import BlockList from './BlockList.vue';
import OverviewCharts from './OverviewCharts.vue';
import SearchBar from './SearchBar.vue';
import OverviewStats from './OverviewStats.vue';

// Stores
const explorerStore = useExplorerStore();
const currentWorkspaceStore = useCurrentWorkspaceStore();

// Utils
const $fromWei = inject('$fromWei');

// Computed properties for quick stats
const formattedBlockNumber = computed(() => {
    const blockNumber = currentWorkspaceStore.latestBlock?.number;
    return blockNumber ? `#${blockNumber.toLocaleString()}` : 'Loading...';
});

const formattedGasPrice = computed(() => {
    const gasPrice = currentWorkspaceStore.gasPrice;
    if (!gasPrice) return 'N/A';
    return `${$fromWei(gasPrice, 'gwei')} Gwei`;
});

const avgBlockTime = computed(() => {
    const blockTime = currentWorkspaceStore.avgBlockTime;
    if (!blockTime) return 'N/A';
    return `${blockTime.toFixed(2)}s`;
});

onMounted(() => {
    console.log('[Overview] Component mounted');
    console.log('[Overview] Current route:', window.location.pathname);
});
</script>

<style scoped>
.overview {
    width: 100%;
    min-height: 100vh;
    background-color: var(--app-background);
}

/* Hero Section */
.hero-section {
    position: relative;
    padding: 60px 0 80px;
    overflow: hidden;
}

.hero-gradient {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(135deg, 
        rgba(var(--v-theme-primary), 0.08) 0%,
        rgba(var(--v-theme-primary), 0.04) 50%,
        transparent 100%
    );
    z-index: 0;
}

.v-theme--dark .hero-gradient {
    background: linear-gradient(135deg, 
        rgba(var(--v-theme-primary), 0.15) 0%,
        rgba(var(--v-theme-primary), 0.08) 50%,
        transparent 100%
    );
}

.hero-content {
    position: relative;
    z-index: 1;
    max-width: 1200px;
    padding: 0 16px;
}

.hero-text-wrapper {
    text-align: center;
    margin-bottom: 2rem;
}

.hero-title {
    font-size: 2.5rem;
    font-weight: 600;
    color: var(--text-primary);
    letter-spacing: -0.03em;
}

.search-wrapper {
    max-width: 720px;
    margin: 0 auto;
    width: 100%;
}

/* Quick Stats Container */
.quick-stats-container {
    max-width: 1400px;
    margin-top: -20px;
    margin-bottom: 32px;
    padding: 0 16px;
}

.quick-stats-row {
    background: rgba(255, 255, 255, 0.7);
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(var(--v-border-color), 0.18);
    border-radius: 16px;
    padding: 8px;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
}

.v-theme--dark .quick-stats-row {
    background: rgba(30, 30, 30, 0.7);
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
}

.stat-col {
    padding: 8px !important;
}

.quick-stat-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    border-radius: 8px;
    transition: background-color 0.2s ease;
}

.quick-stat-item:hover {
    background-color: rgba(var(--v-theme-primary), 0.04);
}

.stat-icon {
    flex-shrink: 0;
}

.stat-content {
    flex: 1;
    min-width: 0;
}

.stat-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
}

.stat-value {
    font-size: 1rem;
    font-weight: 700;
    color: var(--text-primary);
    line-height: 1.2;
}

.stat-value-success {
    color: rgb(var(--v-theme-success));
}

/* Content Container */
.content-container {
    position: relative;
    padding-bottom: 60px;
    max-width: 1400px;
}

/* Section Header */
.section-header {
    padding: 0 8px;
}

.section-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.02em;
    margin-bottom: 4px;
}

.section-subtitle {
    font-size: 0.875rem;
    color: var(--text-secondary);
    font-weight: 400;
}

/* Data Cards */
.data-card {
    background: rgba(255, 255, 255, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(var(--v-border-color), 0.18);
    border-radius: 16px !important;
    overflow: hidden;
    height: 100%;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
}

.v-theme--dark .data-card {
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

.card-title {
    font-size: 1rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.01em;
}

.view-all-btn {
    font-weight: 600;
    text-transform: none;
    letter-spacing: 0;
}

.view-all-btn :deep(.v-icon) {
    transition: transform 0.2s ease;
}

.view-all-btn:hover :deep(.v-icon) {
    transform: translateX(4px);
}

/* Mobile Responsive */
@media (max-width: 960px) {
    .hero-section {
        padding: 48px 0 60px;
    }
    
    .hero-title {
        font-size: 2rem;
    }
    
    .quick-stats-container {
        margin-top: -10px;
        margin-bottom: 24px;
    }
}

@media (max-width: 600px) {
    .hero-section {
        padding: 32px 0 48px;
    }
    
    .hero-title {
        font-size: 1.75rem;
    }
    
    .hero-text-wrapper {
        margin-bottom: 1.5rem;
    }
    
    .quick-stats-row {
        padding: 4px;
    }
    
    .stat-col {
        padding: 4px !important;
    }
    
    .quick-stat-item {
        padding: 12px 8px;
        gap: 8px;
    }
    
    .stat-label {
        font-size: 0.6875rem;
    }
    
    .stat-value {
        font-size: 0.875rem;
    }
    
    .section-title {
        font-size: 1.25rem;
    }
    
    .card-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
        padding: 16px !important;
    }
    
    .view-all-btn {
        align-self: flex-end;
    }
}
</style>
