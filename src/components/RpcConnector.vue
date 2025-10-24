<template>
    <v-app-bar elevation="0" :class="['top-info-bar']" height="44">
        <v-container class="d-flex align-center justify-space-between info-container">
            <div class="d-flex align-center flex-grow-1">
                <!-- Desktop Info Section -->
                <template v-if="!$vuetify.display.mobile">
                    <div class="info-items d-flex align-center">
                        <template v-if="isUserAdmin && !currentWorkspaceStore.public">
                            <div class="info-item">
                                <v-icon size="16" class="mr-1 info-icon">mdi-server</v-icon>
                                <span class="info-text" style="max-width: 50ch; text-overflow: ellipsis; overflow: hidden;">{{ shortRpcUrl(currentWorkspaceStore.rpcServer) }}</span>
                            </div>
                            <v-divider vertical class="info-divider"></v-divider>
                        </template>
                        <template v-if="currentWorkspaceStore.currentBlock.number !== null && currentWorkspaceStore.currentBlock.number !== undefined">
                            <div class="info-item">
                                <v-icon size="16" class="mr-1 info-icon">mdi-cube-outline</v-icon>
                                <span class="info-text">Block: <router-link class="info-link" :to="'/block/' + currentWorkspaceStore.currentBlock.number">{{ currentWorkspaceStore.currentBlock.number && commify(currentWorkspaceStore.currentBlock.number) }}</router-link></span>
                            </div>
                        </template>
                        <template v-if="explorerStore.id && explorerStore.gasAnalyticsEnabled && gasPrice">
                            <v-divider vertical class="info-divider"></v-divider>
                            <div class="info-item">
                                <v-icon size="16" class="mr-1 info-icon">mdi-gas-station</v-icon>
                                <span class="info-text">Gas: <router-link class="info-link" :to="'/gas'">{{ gasPrice }}</router-link></span>
                            </div>
                        </template>
                        <div v-show="processingContracts" class="info-item">
                            <v-divider vertical class="info-divider"></v-divider>
                            <v-progress-circular indeterminate class="mr-2" size="14" width="2"></v-progress-circular>
                            <span class="info-text">Processing...</span>
                        </div>
                    </div>
                </template>

                <v-spacer></v-spacer>

                <!-- Theme Toggle -->
                <div class="theme-toggle-wrapper">
                    <theme-toggle />
                </div>
            </div>
        </v-container>
    </v-app-bar>
</template>

<script setup>
import { ref, onMounted, computed, inject } from 'vue';
import { useRoute } from 'vue-router';
import { commify } from '../lib/bigNumberShim';
import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';
import { useExplorerStore } from '../stores/explorer';
import { useEnvStore } from '../stores/env';
import { useUserStore } from '../stores/user';
import { shortRpcUrl } from '@/lib/utils';
import SearchBar from './SearchBar.vue';
import ThemeToggle from './ThemeToggle.vue';

const MINIMUM_DISPLAY_GWEI = 10000000;

// Props
const props = defineProps({
    styles: {
        type: Object,
        default: () => ({})
    }
});

// Emits
const emit = defineEmits(['toggleMenu']);

// Inject services
const $pusher = inject('$pusher');
const $server = inject('$server');
const $fromWei = inject('$fromWei');

// Store instances
const currentWorkspaceStore = useCurrentWorkspaceStore();
const explorerStore = useExplorerStore();
const envStore = useEnvStore();
const userStore = useUserStore();

// Route instance
const route = useRoute();

// Reactive state
const processingContracts = ref(false);
const page = ref(null);
const gasPrice = ref(null);

// Computed properties
const isUserAdmin = computed(() => envStore.isAdmin);
const isNotOverviewPage = computed(() => {
    const isOverview = route.path === '/' || route.path === '/overview';
    console.log('[RpcConnector] Route path:', route.path, 'isOverview:', isOverview);
    return !isOverview;
});


const processContracts = async () => {
    processingContracts.value = true;
    try {
        await $server.processContracts(currentWorkspaceStore.rpcServer);
    } catch (error) {
        console.log(error);
    } finally {
        processingContracts.value = false;
    }
};

const processTransactions = async () => {
    try {
        const { data } = await $server.getProcessableTransactions();
        data.forEach(transaction => 
            $server.processTransaction(currentWorkspaceStore, transaction)
        );
    } catch (error) {
        console.log(error);
    }
};

const processFailedTransactions = async () => {
    try {
        const { data } = await $server.getFailedProcessableTransactions();
        await $server.processFailedTransactions(data, currentWorkspaceStore);
    } catch (error) {
        console.log(error);
    }
};

const getAccounts = async () => {
    try {
        const { data: { items } } = await $server.getImportedAccounts({ page: -1 });
        currentWorkspaceStore.updateAccounts(items);
    } catch (error) {
        console.log(error);
    }
};

// Lifecycle hooks and initialization
onMounted(async () => {
    console.log('[RpcConnector] Component mounted - setting up WebSocket subscriptions');
    console.log('[RpcConnector] Current route path:', route.path);
    console.log('[RpcConnector] isNotOverviewPage:', isNotOverviewPage.value);
    console.log('[RpcConnector] Current workspace public status:', currentWorkspaceStore.public);
    console.log('[RpcConnector] Pusher available:', !!$pusher);
    
    page.value = route.path;
    try {
        const { data: { items } } = await $server.getBlocks({ page: 1, itemsPerPage: 1 }, false);
        if (items.length) {
            currentWorkspaceStore.updateCurrentBlock(items[0]);
        }
    } catch (error) {
        console.log(error);
    }

    if (userStore.isAdmin) {
        getAccounts();
    }

    if (!currentWorkspaceStore.public) {
        processContracts();
        processTransactions();
        processFailedTransactions();
        
        $pusher.onNewContract(processContracts);
        $pusher.onNewProcessableTransactions((transaction) => 
            $server.processTransaction(currentWorkspaceStore, transaction)
        );
        $pusher.onNewFailedTransactions((transaction) => 
            $server.processFailedTransactions([transaction], currentWorkspaceStore.rpcServer)
        );

        if (currentWorkspaceStore.browserSyncEnabled === true) {
            currentWorkspaceStore.startBrowserSync();
        }
    } else {
        // For public workspaces, still set up WebSocket subscriptions for UI updates
        console.log('[RpcConnector] Setting up WebSocket subscriptions for public workspace');
        console.log('[RpcConnector] Pusher instance:', $pusher);
        
        // Set up global WebSocket subscriptions that will be used by components
        $pusher.onNewContract(() => {
            console.log('[RpcConnector] New contract detected - refreshing UI');
            // Trigger a global event that components can listen to
            window.dispatchEvent(new CustomEvent('ethernal:newContract'));
        });
        
        $pusher.onNewProcessableTransactions((transaction) => {
            console.log('[RpcConnector] New processable transaction detected - refreshing UI');
            // Trigger a global event that components can listen to
            window.dispatchEvent(new CustomEvent('ethernal:newTransaction', { detail: transaction }));
        });
        
        $pusher.onNewFailedTransactions((transaction) => {
            console.log('[RpcConnector] New failed transaction detected - refreshing UI');
            // Trigger a global event that components can listen to
            window.dispatchEvent(new CustomEvent('ethernal:newFailedTransaction', { detail: transaction }));
        });
    }

    console.log('[RpcConnector] Setting up block subscription');
    $pusher.onNewBlock(block => {
        console.log('[RpcConnector] New block received:', block);
        if (block.number > currentWorkspaceStore.currentBlock.number) {
            currentWorkspaceStore.updateCurrentBlock(block);
        }
        
        // Trigger global event for components to listen to
        console.log('[RpcConnector] New block detected - triggering global event');
        window.dispatchEvent(new CustomEvent('ethernal:newBlock', { detail: block }));
    });

    if (explorerStore.id && explorerStore.gasAnalyticsEnabled) {
        $pusher.onNewBlockEvent(blockEvent => {
            if (blockEvent.gasPrice < 0) {
                gasPrice.value = '0 gwei';
            } else if (blockEvent.gasPrice < MINIMUM_DISPLAY_GWEI) {
                gasPrice.value = '<0.01 gwei';
            } else {
                gasPrice.value = $fromWei(blockEvent.gasPrice, 'gwei', 'gwei', false, 2);
            }
        });
    }
});
</script>

<style scoped>
/* Top Info Bar */
.v-app-bar.top-info-bar {
    background: rgba(var(--v-theme-surface), 0.6) !important;
    backdrop-filter: blur(12px) saturate(180%);
    -webkit-backdrop-filter: blur(12px) saturate(180%);
    border-bottom: 1px solid rgba(var(--v-border-color), 0.08);
}

.v-theme--dark .v-app-bar.top-info-bar {
    background: rgba(20, 20, 20, 0.7) !important;
    backdrop-filter: blur(12px) saturate(180%);
    -webkit-backdrop-filter: blur(12px) saturate(180%);
}

.info-container {
    max-width: 1400px !important;
    padding-left: 24px !important;
    padding-right: 24px !important;
}

.info-items {
    gap: 4px;
}

.info-item {
    display: flex;
    align-items: center;
    padding: 4px 12px;
    border-radius: 6px;
    transition: background-color 0.2s ease;
}

.info-item:hover {
    background-color: rgba(var(--v-theme-primary), 0.04);
}

.info-icon {
    color: var(--text-secondary);
    opacity: 0.8;
}

.info-text {
    font-size: 0.8125rem;
    font-weight: 500;
    color: var(--text-secondary);
    display: flex;
    align-items: center;
    letter-spacing: -0.01em;
}

.info-link {
    color: var(--text-primary);
    text-decoration: none;
    font-weight: 600;
    transition: color 0.2s ease;
    margin-left: 4px;
}

.info-link:hover {
    color: rgb(var(--v-theme-primary));
}

.info-divider {
    height: 16px;
    margin: 0 12px;
    opacity: 0.15;
}

.theme-toggle-wrapper {
    display: flex;
    align-items: center;
}

/* Progress circular color */
.v-progress-circular {
    color: rgb(var(--v-theme-primary));
}

/* Mobile specific styles */
@media (max-width: 600px) {
    .info-container {
        padding-left: 16px !important;
        padding-right: 16px !important;
    }
    
    .info-text {
        font-size: 0.75rem;
    }
    
    .info-item {
        padding: 4px 8px;
    }
    
    .info-divider {
        margin: 0 8px;
    }
}
</style>
