<template>
    <v-data-table-server
        class="block-list-table hide-table-count"
        :loading="loading"
        :items="blocks"
        :items-length="blockCount"
        :sort-by="currentOptions.sortBy"
        :must-sort="true"
        :hide-default-footer="dense"
        :disable-pagination="true"
        :hide-default-header="dense"
        :item-class="rowClasses"
        items-per-page-text="Blocks per page:"
        no-data-text="No blocks indexed yet"
        last-icon=""
        first-icon=""
        :items-per-page-options="[
            { value: 10, title: '10' },
            { value: 25, title: '25' },
            { value: 100, title: '100' }
        ]"
        :headers="headers"
        @update:options="getBlocks">
        <template v-slot:[`footer.page-text`]=""></template>
        <template v-slot:item.number="{ item }">
            <div class="d-flex align-center">
                <v-tooltip location="top">
                    <template v-slot:activator="{ props }">
                        <v-progress-circular v-if="item.state == 'syncing'" v-bind="props" size="14" width="2" indeterminate color="primary" class="mr-2"></v-progress-circular>
                    </template>
                    <span v-if="item.state == 'syncing'">Indexing block...</span>
                </v-tooltip>
                <router-link class="block-link" :to="'/block/' + item.number">{{ commify(item.number) }}</router-link>
            </div>
        </template>
        <template v-slot:item.timestamp="{ item }">
            <div class="my-2 text-left">
                {{ $dt.shortDate(item.timestamp) }}<br>
                <small class="text-caption text-medium-emphasis">{{ $dt.fromNow(item.timestamp) }}</small>
            </div>
        </template>
        <template v-slot:item.gasUsed="{ item }">
            <div class="gas-used-cell">
                <div class="d-flex align-center">
                    <span>{{ commify(item.gasUsed) }}</span>
                    <span class="text-caption ml-1">({{ calculateGasPercentage(item) }}%)</span>
                </div>
                <v-progress-linear
                    class="mt-1"
                    :model-value="calculateGasPercentage(item)"
                    height="2"
                    color="primary"
                    bg-color="primary-lighten-4"
                ></v-progress-linear>
            </div>
        </template>
        <template v-slot:item.transactionNumber="{ item }">
            <router-link class="tx-count-link" :to="'/block/' + item.number + '#transactions'">
                {{ item.transactionsCount }} <template v-if="dense"> transaction<template v-if="item.transactionsCount != 1">s</template></template>
            </router-link>
        </template>
        <template v-slot:item.miner="{ item }">
            <router-link class="address-link" :to="'/address/' + item.miner">
                {{ item.miner ? item.miner.substring(0, 8) + '...' + item.miner.substring(item.miner.length - 6) : '' }}
            </router-link>
        </template>
    </v-data-table-server>
</template>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount, inject } from 'vue';

const props = defineProps({
    dense: Boolean,
    batchNumber: {
        type: Number,
        required: false
    }
});

import { commify } from '../lib/bigNumberShim';

// State
const blocks = ref([]);
const blockCount = ref(0);
const headers = ref([]);
const loading = ref(true);
const currentOptions = reactive({ 
    page: 1, 
    itemsPerPage: 10, 
    sortBy: [{ key: 'number', order: 'desc' }] 
});
let pusherChannelHandler = null;

// Directly inject the provided values
const $dt = inject('$dt');
const $server = inject('$server');
const $pusher = inject('$pusher');

const rowClasses = (item) => {
    if (item.state === 'syncing')
        return 'isSyncing';
};

const calculateGasPercentage = (item) => {
    if (!item || !item.gasLimit || !item.gasUsed) return 0;
    
    // Handle cases where gasLimit or gasUsed might be strings (from API)
    const gasUsed = typeof item.gasUsed === 'string' ? parseFloat(item.gasUsed) : item.gasUsed;
    const gasLimit = typeof item.gasLimit === 'string' ? parseFloat(item.gasLimit) : item.gasLimit;
    
    if (isNaN(gasUsed) || isNaN(gasLimit) || gasLimit === 0) return 0;
    
    const percentage = (gasUsed / gasLimit) * 100;
    return parseFloat(percentage.toFixed(2));
};

const getBlocks = ({ page, itemsPerPage, sortBy } = {}) => {
    loading.value = true;

    if (!page || !itemsPerPage || !sortBy || !sortBy.length) {
        loading.value = false;
        return;
    }

    // Update current options
    Object.assign(currentOptions, {
        page,
        itemsPerPage,
        sortBy
    });

    const fn = props.batchNumber ?
        $server.getOrbitBatchBlocks({ batchNumber: props.batchNumber, page, itemsPerPage, orderBy: sortBy[0].key, order: sortBy[0].order }) :
        $server.getBlocks({ page, itemsPerPage, orderBy: sortBy[0].key, order: sortBy[0].order });

    fn.then(({ data }) => {
        blocks.value = data.items;
        blockCount.value = data.items.length == currentOptions.itemsPerPage ?
            (currentOptions.page * data.items.length) + 1 :
            currentOptions.page * data.items.length;
    })
    .catch(console.log)
    .finally(() => loading.value = false);
};

// Setup component on mount
onMounted(() => {
    // Initialize table headers
    headers.value.push(
        { title: 'Block', key: 'number' },
        { title: 'Mined On', key: 'timestamp' },
        { title: 'Transaction Count', key: 'transactionNumber', sortable: false },
    );
    
    if (!props.dense) {
        headers.value.push(
            { title: 'Gas Used', key: 'gasUsed', sortable: false },
            { title: 'Fee Recipient', key: 'miner', sortable: false }
        );
    }

    // Set up Pusher channel handler
    if ($pusher) {
        console.log('[BlockList] Setting up WebSocket subscription for new blocks');
        pusherChannelHandler = $pusher.onNewBlock((data) => {
            console.log('[BlockList] onNewBlock fired with data:', data);
            // Always jump to first page and refetch immediately to show the latest block
            const opts = {
                page: 1,
                itemsPerPage: currentOptions.itemsPerPage,
                sortBy: currentOptions.sortBy
            };
            getBlocks(opts);
            // Fetch again shortly after to avoid race with DB commit/replication delays
            setTimeout(() => getBlocks(opts), 400);
        });
    } else {
        console.log('[BlockList] $pusher not available');
    }

    // Also listen for global events from RpcConnector
    const handleGlobalNewBlock = () => {
        console.log('[BlockList] Global new block event received - refreshing blocks');
        getBlocks(currentOptions);
    };

    window.addEventListener('ethernal:newBlock', handleGlobalNewBlock);
    
    // Store the event listener for cleanup
    window._blockListGlobalListener = handleGlobalNewBlock;
});

// Clean up on unmount
onBeforeUnmount(() => {
    if (pusherChannelHandler) {
        pusherChannelHandler.unbind();
        pusherChannelHandler = null;
    }
    
    // Clean up global event listener
    if (window._blockListGlobalListener) {
        window.removeEventListener('ethernal:newBlock', window._blockListGlobalListener);
        window._blockListGlobalListener = null;
    }
});
</script>

<style scoped>
/* Table Styling */
.block-list-table :deep(.v-data-table__tr) {
    transition: background-color 0.2s ease;
}

.block-list-table :deep(.v-data-table__tr:hover) {
    background-color: rgba(var(--v-theme-primary), 0.04) !important;
}

.block-list-table :deep(.v-data-table-header__content) {
    font-weight: 700;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--text-secondary);
}

.block-list-table :deep(td) {
    padding-top: 16px !important;
    padding-bottom: 16px !important;
    border-bottom: 1px solid rgba(var(--v-border-color), 0.08) !important;
}

.block-list-table :deep(.isSyncing) {
    font-style: italic;
    opacity: 0.6;
}

/* Link Styles */
.block-link {
    text-decoration: none;
    color: rgb(var(--v-theme-primary));
    font-weight: 600;
    font-size: 0.875rem;
    transition: opacity 0.2s ease;
}

.block-link:hover {
    opacity: 0.8;
}

.tx-count-link {
    text-decoration: none;
    color: var(--text-primary);
    font-weight: 500;
    font-size: 0.875rem;
    transition: color 0.2s ease;
}

.tx-count-link:hover {
    color: rgb(var(--v-theme-primary));
}

.address-link {
    text-decoration: none;
    color: var(--text-secondary);
    font-family: 'Courier New', monospace;
    font-size: 0.8125rem;
    transition: color 0.2s ease;
}

.address-link:hover {
    color: rgb(var(--v-theme-primary));
}

/* Gas Used Cell */
.gas-used-cell {
    max-width: 200px;
    min-width: 120px;
}

.gas-used-cell :deep(.v-progress-linear) {
    border-radius: 2px;
    overflow: hidden;
}
</style>
