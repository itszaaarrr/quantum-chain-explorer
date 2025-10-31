<template>
    <v-container fluid class="block-detail-page px-4">
        <div class="page-header mb-6">
            <h1 class="page-title">Block <span class="block-number">#{{ props.number }}</span></h1>
            <v-alert density="compact" variant="tonal" type="info" class="mt-3" v-if="block && block.syncedTransactionCount < block.transactionsCount">
                Some transactions in this block are still being processed ({{ block.syncedTransactionCount }} / {{ block.transactionsCount }}).
            </v-alert>
        </div>
        <template v-if="loading">
            <v-card class="detail-card" elevation="0">
                <v-card-text>
                    <v-skeleton-loader type="list-item-three-line"></v-skeleton-loader>
                    <v-skeleton-loader type="list-item-three-line"></v-skeleton-loader>
                    <v-skeleton-loader type="list-item-three-line"></v-skeleton-loader>
                </v-card-text>
            </v-card>
        </template>
        <template v-else-if="block">
            <!-- Navigation Tabs -->
            <div class="tabs-wrapper mb-4">
                <v-chip-group v-model="selectedTab" mandatory class="custom-tabs">
                    <v-chip value="overview" :class="{ 'active-tab': selectedTab === 'overview' }">Overview</v-chip>
                    <v-chip value="transactions" :class="{ 'active-tab': selectedTab === 'transactions' }">Transactions ({{ block.transactionsCount || 0 }})</v-chip>
                </v-chip-group>
            </div>

            <!-- Tab Content -->
            <template v-if="selectedTab === 'overview'">
                <Block-Overview 
                    :block="block" 
                    @change-tab="selectedTab = $event"
                />
            </template>

            <template v-if="selectedTab === 'transactions'">
                <Block-Transaction-List 
                    :blockNumber="number" 
                    @list-updated="listUpdated(number)"
                />
            </template>
        </template>
        <template v-else>
            <v-card class="detail-card empty-state" elevation="0">
                <v-card-text>
                    <div class="d-flex align-center justify-center py-12">
                        <v-icon size="48" class="mr-4 text-medium-emphasis">mdi-cube-outline</v-icon>
                        <div>
                            <div class="text-h6 mb-2">Block Not Found</div>
                            <span class="text-body-2 text-medium-emphasis">
                                This block has not been mined. Current block: 
                                <router-link class="info-link" :to="'/block/' + currentWorkspaceStore.currentBlock.number">
                                    {{ currentWorkspaceStore.currentBlock.number && commify(currentWorkspaceStore.currentBlock.number) }}
                                </router-link>
                            </span>
                        </div>
                    </div>
                </v-card-text>
            </v-card>
        </template>
    </v-container>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, inject } from 'vue';
import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';
import { commify } from '../lib/bigNumberShim';
import { useTheme } from 'vuetify';
import { getBestContrastingColor } from '../lib/utils';
import BlockOverview from './BlockOverview.vue';
import BlockTransactionList from './BlockTransactionList.vue';

// Get Vue instance to access global properties
const $server = inject('$server');
const $pusher = inject('$pusher');

// Props
const props = defineProps({
    number: {
        type: [String, Number],
        required: true
    }
});

// Stores
const currentWorkspaceStore = useCurrentWorkspaceStore();

// Reactive state
const block = ref(null);
const pusherChannelHandler = ref(null);
const loading = ref(true);
const selectedTab = ref('overview');

const theme = useTheme();

const loadBlock = (number) => {
    loading.value = true;
    $server.getBlock(number)
        .then(({ data }) => block.value = data)
        .catch(console.log)
        .finally(() => loading.value = false);
};

const listUpdated = (number) => {
    $server.getBlock(number)
        .then(({ data }) => block.value = data)
        .catch(console.log);
};

// Update URL hash when tab changes
const updateUrlHash = (tab) => {
    if (tab === 'overview') {
        if (window.location.hash) {
            history.pushState(null, null, window.location.pathname);
        }
    } else {
        history.pushState(null, null, `#${tab}`);
    }
};

// Handle hash changes
const handleHashChange = () => {
    const hash = window.location.hash.substring(1);
    if (hash === 'transactions') {
        selectedTab.value = 'transactions';
    } else if (hash === '') {
        selectedTab.value = 'overview';
    }
};

// Computed properties
const contrastingColor = computed(() => {
    return getBestContrastingColor(theme.current.value.colors['surface-variant'], theme.current.value.colors);
});

// Lifecycle hooks
onMounted(() => {
    // Check for hash in URL on initial load
    handleHashChange();
    
    // Listen for hash changes
    window.addEventListener('hashchange', handleHashChange);
    
    pusherChannelHandler.value = $pusher.onNewBlock(data => {
        if (data.number == props.number)
            loadBlock(props.number);
    });
});

onBeforeUnmount(() => {
    // Remove hash change listener
    window.removeEventListener('hashchange', handleHashChange);
    
    if (pusherChannelHandler.value) {
        pusherChannelHandler.value.unbind(null, null);
    }
});

// Watch for changes to the number prop
watch(() => props.number, (newNumber) => {
    loadBlock(newNumber);
}, { immediate: true });

// Watch for tab changes to update URL hash
watch(() => selectedTab.value, (newTab) => {
    updateUrlHash(newTab);
});
</script>

<style scoped>
.block-detail-page {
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

.block-number {
    color: var(--text-secondary);
    font-weight: 600;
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

/* Card Styling */
.detail-card {
    background: rgba(255, 255, 255, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(var(--v-border-color), 0.18);
    border-radius: 16px !important;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
}

.v-theme--dark .detail-card {
    background: rgba(30, 30, 30, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
}

.empty-state {
    text-align: center;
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
    .block-detail-page {
        padding-top: 16px;
    }
    
    .page-title {
        font-size: 1.5rem;
    }
}
</style>
