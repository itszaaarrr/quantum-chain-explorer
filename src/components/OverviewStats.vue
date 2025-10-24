<template>
    <v-card class="stats-card" height="100%" elevation="0">
        <v-card-text class="pa-6">
            <v-row class="stats-grid">
                <v-col cols="12" sm="6" class="stat-item d-flex flex-column">
                    <StatNumber
                        title="Latest Block"
                        :value="currentWorkspaceStore.currentBlock.number !== null && currentWorkspaceStore.currentBlock.number !== undefined ? currentWorkspaceStore.currentBlock.number.toLocaleString() : ''"
                        :raw="true"
                        :loading="currentWorkspaceStore.currentBlock.number === undefined || currentWorkspaceStore.currentBlock.number === null"
                        icon="mdi-cube-outline"
                        :border="false"
                    />
                    <v-divider class="mt-5" width="90%"></v-divider>
                </v-col>
                <v-col cols="12" sm="6" class="stat-item d-flex flex-column">
                    <StatNumber
                        title="Total Tx Count"
                        :value="txCountTotal"
                        :loading="txCountTotalLoading"
                        :border="false"
                    />
                    <v-divider class="mt-5" width="90%"></v-divider>
                </v-col>
                <v-col cols="12" sm="6" class="stat-item d-flex flex-column">
                    <StatNumber
                        title="24h Tx Count"
                        :value="txCount24h"
                        :loading="txCount24hLoading"
                        :border="false"
                    />
                    <v-divider class="mt-5" width="90%"></v-divider>
                </v-col>
                <v-col cols="12" sm="6" class="stat-item d-flex flex-column">
                    <StatNumber
                        title="Total Active Wallets Count"
                        infoTooltip="An active wallet is an address that has sent at least one transaction."
                        :value="activeWalletCount"
                        :loading="activeWalletCountLoading"
                        :border="false"
                    />
                    <v-divider class="mt-5" width="90%"></v-divider>
                </v-col>
                <v-col cols="12" sm="6" class="stat-item d-flex flex-column" v-if="explorerStore.totalSupply">
                    <StatNumber
                        title="Total Supply"
                        :raw="true"
                        :value="formattedTotalSupply"
                        :loading="!formattedTotalSupply"
                        :border="false"
                    />
                </v-col>
            </v-row>
        </v-card-text>
    </v-card>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, inject, computed } from 'vue';
import StatNumber from './StatNumber.vue';

import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';
import { useExplorerStore } from '../stores/explorer';

const currentWorkspaceStore = useCurrentWorkspaceStore();
const explorerStore = useExplorerStore();

const $server = inject('$server');
const $pusher = inject('$pusher');
const $fromWei = inject('$fromWei');

// Reactive state
const activeWalletCount = ref(0);
const activeWalletCountLoading = ref(false);
const txCountTotal = ref(0);
const txCountTotalLoading = ref(false);
const txCount24h = ref(0);
const txCount24hLoading = ref(false);

// Data fetching methods
const getActiveWalletCount = async () => {
    activeWalletCountLoading.value = true;
    try {
        const { data: { count }} = await $server.getActiveWalletCount();
        activeWalletCount.value = count;
    } catch (error) {
        console.error('Error fetching active wallet count:', error);
    } finally {
        activeWalletCountLoading.value = false;
    }
};

const getTxCountTotal = async () => {
    txCountTotalLoading.value = true;
    try {
        const { data: { count }} = await $server.getTxCountTotal();
        txCountTotal.value = count;
    } catch (error) {
        console.error('Error fetching total transaction count:', error);
    } finally {
        txCountTotalLoading.value = false;
    }
};

const getTxCount24h = async () => {
    txCount24hLoading.value = true;
    try {
        const { data: { count }} = await $server.getTxCount24h();
        txCount24h.value = count;
    } catch (error) {
        console.error('Error fetching 24h transaction count:', error);
    } finally {
        txCount24hLoading.value = false;
    }
};

const formattedTotalSupply = computed(() => {
    return $fromWei(explorerStore.totalSupply, 'ether', explorerStore.token);
});

// Initialize data
let pusherUnbinder = null;

onMounted(() => {
    getActiveWalletCount();
    getTxCountTotal();
    getTxCount24h();

    // Refresh stats on new blocks to keep 24h/total counts in sync with latest block number
    if ($pusher) {
        pusherUnbinder = $pusher.onNewBlock(() => {
            getTxCountTotal();
            getTxCount24h();
            // Schedule a second fetch shortly after to avoid race conditions
            setTimeout(() => {
                getTxCountTotal();
                getTxCount24h();
            }, 400);
        });
    }
});

onBeforeUnmount(() => {
    if (pusherUnbinder) {
        pusherUnbinder.unbind();
        pusherUnbinder = null;
    }
});
</script>

<style scoped>
.stats-card {
    background: rgba(255, 255, 255, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(var(--v-border-color), 0.18);
    border-radius: 16px !important;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
}

.v-theme--dark .stats-card {
    background: rgba(30, 30, 30, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
}

.stats-grid {
    padding: 0;
}

.stat-item {
    display: flex;
    align-items: stretch;
}

.stat-item :deep(.v-card) {
    width: 100%;
}

/* Hide dividers for last row */
@media (min-width: 600px) {
    /* On 2-column layout, hide last 2 items' dividers */
    .stat-item:nth-last-child(1) .v-divider,
    .stat-item:nth-last-child(2) .v-divider {
        display: none;
    }
}

@media (max-width: 599px) {
    /* On mobile, only hide last item's divider */
    .stat-item:last-child .v-divider {
        display: none;
    }
}
</style>
