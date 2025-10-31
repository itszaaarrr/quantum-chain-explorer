<template>
    <v-container fluid class="transaction-detail-page px-4">
        <div class="page-header mb-6">
            <h1 class="page-title">Transaction Details</h1>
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
        <template v-else-if="transaction.hash && !loading">
            <!-- Navigation Tabs -->
            <div class="tabs-wrapper mb-4">
                <v-chip-group v-model="selectedTab" mandatory class="custom-tabs">
                    <v-chip value="overview" :class="{ 'active-tab': selectedTab === 'overview' }">Overview</v-chip>
                    <v-chip value="internal" v-if="hasInternalTxns" :class="{ 'active-tab': selectedTab === 'internal' }">Internal Transactions ({{ transaction.internalTransactionCount }})</v-chip>
                    <v-chip v-if="hasLogs" value="logs" :class="{ 'active-tab': selectedTab === 'logs' }">Logs ({{ logCount }})</v-chip>
                    <v-chip value="statechange" v-if="transaction.tokenBalanceChangeCount > 0" :class="{ 'active-tab': selectedTab === 'statechange' }">State Changes ({{ transaction.tokenBalanceChangeCount }})</v-chip>
                </v-chip-group>
            </div>

            <!-- Tab Content -->
            <Transaction-Overview 
                v-show="selectedTab === 'overview'" 
                :transaction="transaction"
                @error="handleComponentError"
            />
            
            <Transaction-Internal-Txns
                v-if="hasInternalTxns && selectedTab === 'internal'"
                :transaction="transaction"
                @error="handleComponentError"
            />
            
            <Transaction-Logs
                v-if="hasLogs && selectedTab === 'logs'"
                :hash="transaction.hash"
                ref="logsComponent"
            />

            <Transaction-State
                v-if="transaction.tokenBalanceChangeCount > 0 && selectedTab === 'statechange'"
                :transaction="transaction"
            />
        </template>
        <template v-else>
            <v-card class="detail-card empty-state" elevation="0">
                <v-card-text>
                    <div class="d-flex align-center justify-center py-12">
                        <v-icon size="48" class="mr-4 text-medium-emphasis">mdi-alert-circle-outline</v-icon>
                        <div>
                            <div class="text-h6 mb-2">Transaction Not Found</div>
                            <span class="text-body-2 text-medium-emphasis">
                                Cannot find transaction. If you just sent it, it might not have been picked up yet by our indexer.
                                This page will refresh automatically as soon as we find it.
                            </span>
                        </div>
                    </div>
                </v-card-text>
            </v-card>
        </template>
    </v-container>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, inject } from 'vue';
import { useTheme } from 'vuetify';
import { useRouter } from 'vue-router';
import { getBestContrastingColor } from '../lib/utils';
import TransactionOverview from './TransactionOverview.vue';
import TransactionLogs from './TransactionLogs.vue';
import TransactionInternalTxns from './TransactionInternalTxns.vue';
import TransactionState from './TransactionState.vue';
import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';

const props = defineProps(['hash']);

// Inject all required globals
const $server = inject('$server');
const $pusher = inject('$pusher');

const currentWorkspaceStore = useCurrentWorkspaceStore();

// Reactive state with optimized defaults
const transaction = ref({
    error: '',
    value: '0',
    gasPrice: '0',
    gasLimit: '0',
    trace: null,
    tokenTransferCount: 0,
    receipt: null,
    formattedBalanceChanges: {},
    block: {},
    contract: {},
    traceSteps: []
});
const loading = ref(false);
const selectedTab = ref('overview');
const logsComponent = ref(null);
let pusherUnsubscribe = null;

// Computed properties for improved null safety
const hasLogs = computed(() => transaction.value.receipt && transaction.value.receipt.logCount > 0);
const logCount = computed(() => transaction.value.receipt ? transaction.value.receipt.logCount : 0);
const hasInternalTxns = computed(() => currentWorkspaceStore.tracing && transaction.value.internalTransactionCount && transaction.value.internalTransactionCount > 0);

// Initialize empty transaction with safe defaults
const resetTransaction = () => {
    transaction.value = {
        error: '',
        value: '0',
        gasPrice: '0',
        gasLimit: '0',
        trace: null,
        tokenTransferCount: 0,
        receipt: null,
        formattedBalanceChanges: {},
        block: {},
        contract: {},
        traceSteps: []
    };
};

const router = useRouter();
const theme = useTheme();

// Check URL hash for initial tab
const checkUrlHash = () => {
    if (window.location.hash === '#eventlogs') {
        selectedTab.value = 'logs';
    } else if (window.location.hash === '#internal') {
        selectedTab.value = 'internal';
    } else if (window.location.hash === '#statechange') {
        selectedTab.value = 'statechange';
    } else {
        selectedTab.value = 'overview';
    }
};

const contrastingColor = computed(() => {
    return getBestContrastingColor(theme.current.value.colors['surface-variant'], theme.current.value.colors);
});

// Methods
const loadTransaction = async (hash) => {
    if (!hash) return;

    loading.value = true;
    try {
        const { data } = await $server.getTransaction(hash);
        
        // Create a safe transaction object with proper defaults
        const safeTransaction = {
            ...data,
            // Ensure receipt is either the data from the server or null
            receipt: data.receipt || null,
            // Ensure other commonly accessed properties have defaults
            formattedBalanceChanges: data.formattedBalanceChanges || {},
            traceSteps: data.traceSteps || [],
            block: data.block || {},
            contract: data.contract || {}
        };
        
        transaction.value = safeTransaction;
    } catch (error) {
        console.error('Error loading transaction:', error);
        // Keep the current transaction state but mark as not loading
    } finally {
        loading.value = false;
    }
};

// Lifecycle hooks
onMounted(() => {
    pusherUnsubscribe = $pusher.onNewTransaction(data => {
        if (data.hash === props.hash) {
            loadTransaction(props.hash);
        }
    });

    // Check URL hash on mount
    checkUrlHash();

    // Listen for route changes
    router.afterEach(() => {
        checkUrlHash();
    });
});

onUnmounted(() => {
    if (pusherUnsubscribe) {
        if (typeof pusherUnsubscribe.unbind === 'function') {
            pusherUnsubscribe.unbind();
        } else if (typeof pusherUnsubscribe === 'function') {
            pusherUnsubscribe();
        }
    }
});

// Watch with optimization
watch(() => props.hash, (hash) => {
    // Reset state when hash changes
    if (hash !== transaction.value.hash) {
        resetTransaction();
    }
    
    loadTransaction(hash);
}, { immediate: true });

// Update URL hash when tab changes
watch(() => selectedTab.value, (newTab) => {
    const currentPath = router.currentRoute.value.fullPath.split('#')[0];
    let hash = '';
    
    if (newTab === 'logs') {
        hash = '#eventlogs';
    } else if (newTab === 'internal') {
        hash = '#internal';
    } else if (newTab === 'statechange') {
        hash = '#statechange';
    }
    
    router.replace(currentPath + hash);
});

// Error handling
const handleComponentError = (error) => {
    console.error(`Component error: ${error.message}`, error);
    return false; // prevent propagation
};
</script>

<style scoped>
.transaction-detail-page {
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

/* Mobile Responsive */
@media (max-width: 600px) {
    .transaction-detail-page {
        padding-top: 16px;
    }
    
    .page-title {
        font-size: 1.5rem;
    }
    
    .custom-tabs :deep(.v-chip) {
        font-size: 0.75rem;
        padding: 6px 12px;
        height: 36px;
    }
}
</style>
