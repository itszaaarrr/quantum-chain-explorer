<template>
    <div class="overview">
        <div class="hero-section">
            <div class="hero-gradient"></div>
            <v-container class="hero-content">
                <h1 class="hero-title">{{ explorerStore.name || 'Armchain' }} Explorer</h1>
                <div class="search-wrapper">
                    <SearchBar />
                </div>
            </v-container>
        </div>

        <v-container fluid class="content-container px-4">
            <v-row class="align-stretch mb-6">
                <v-col cols="12" md="6">
                    <OverviewStats />
                </v-col>
                <v-col cols="12" md="6">
                    <OverviewCharts />
                </v-col>
            </v-row>

            <v-row>
                <v-col cols="12" md="6">
                    <v-card class="data-card" elevation="0">
                        <v-card-title class="card-title py-4">Latest Blocks</v-card-title>
                        <v-divider></v-divider>
                        <Block-List :dense="true" class="px-4 pb-4" />
                    </v-card>
                </v-col>

                <v-col cols="12" md="6">
                    <v-card class="data-card" elevation="0">
                        <v-card-title class="card-title py-4">Latest Transactions</v-card-title>
                        <v-divider></v-divider>
                        <Transactions-List :dense="true" class="px-4 pb-4" />
                    </v-card>
                </v-col>
            </v-row>
        </v-container>
    </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { useExplorerStore } from '../stores/explorer';

import TransactionsList from './TransactionsList.vue';
import BlockList from './BlockList.vue';
import OverviewCharts from './OverviewCharts.vue';
import SearchBar from './SearchBar.vue';
import OverviewStats from './OverviewStats.vue';

// Stores
const explorerStore = useExplorerStore();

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
    padding: 80px 0 100px;
    overflow: hidden;
}

.hero-gradient {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(135deg, 
        rgba(var(--v-theme-primary), 0.15) 0%,
        rgba(var(--v-theme-primary), 0.08) 50%,
        transparent 100%
    );
    z-index: 0;
}

.v-theme--dark .hero-gradient {
    background: linear-gradient(135deg, 
        rgba(var(--v-theme-primary), 0.2) 0%,
        rgba(var(--v-theme-primary), 0.1) 50%,
        transparent 100%
    );
}

.hero-content {
    position: relative;
    z-index: 1;
    max-width: 1200px;
    padding: 0 16px;
}

.hero-title {
    font-size: 2.5rem;
    font-weight: 700;
    text-align: center;
    margin-bottom: 3rem;
    color: var(--text-primary);
    letter-spacing: -0.02em;
}

.search-wrapper {
    max-width: 720px;
    margin: 0 auto;
    width: 100%;
}

/* Content Container */
.content-container {
    position: relative;
    margin-top: -40px;
    padding-bottom: 60px;
    max-width: 1400px;
}

/* Data Cards */
.data-card {
    background-color: var(--card-background) !important;
    border: 1px solid rgba(var(--v-border-color), 0.12);
    border-radius: 12px !important;
    overflow: hidden;
}

.v-theme--dark .data-card {
    background-color: #1E1E1E !important;
}

.card-title {
    font-size: 1rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.01em;
}

/* Mobile Responsive */
@media (max-width: 960px) {
    .hero-section {
        padding: 60px 0 80px;
    }
    
    .hero-title {
        font-size: 2rem;
        margin-bottom: 2rem;
    }
    
    .content-container {
        margin-top: -30px;
    }
}

@media (max-width: 600px) {
    .hero-section {
        padding: 40px 0 60px;
    }
    
    .hero-title {
        font-size: 1.75rem;
        margin-bottom: 1.5rem;
    }
}
</style>
