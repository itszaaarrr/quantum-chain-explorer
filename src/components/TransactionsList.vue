<template>
    <v-data-table-server
        class="transactions-list-table hide-table-count"
        :dense="dense"
        :loading="loading"
        :items="transactions"
        :items-length="transactionCount"
        :sort-by="currentOptions.sortBy"
        :must-sort="true"
        :headers="headers"
        :hide-default-footer="dense"
        :hide-default-header="dense"
        :row-props="rowClasses"
        no-data-text="No transactions indexed yet"
        last-icon=""
        first-icon=""
        :items-per-page-options="[
            { value: 10, title: '10' },
            { value: 25, title: '25' },
            { value: 100, title: '100' }
        ]"
        item-key="hash"
        @update:options="getTransactions">
        <template v-if="!withCount" v-slot:[`footer.page-text`]=""></template>
        <template v-slot:item.hash="{ item }">
            <div class="d-flex align-center">
                <v-tooltip>
                    <template v-slot:activator="{ props }">
                        <v-icon v-bind="props" size="18" v-show="txStatus(item) == 'succeeded'" class="mr-2 text-success">mdi-check-circle</v-icon>
                        <v-icon v-bind="props" size="18" v-show="txStatus(item) == 'failed'" class="mr-2 text-error">mdi-alert-circle</v-icon>
                        <v-icon v-bind="props" size="18" v-show="txStatus(item) == 'unknown'" class="mr-2 text-grey">mdi-help-circle</v-icon>
                        <v-progress-circular v-bind="props" size="14" width="2" indeterminate v-show="txStatus(item) == 'syncing'" class="mr-2"></v-progress-circular>
                    </template>
                    <span v-show="txStatus(item) == 'succeeded'">Succeeded Transaction</span>
                    <span v-show="txStatus(item) == 'failed'">Failed Transaction</span>
                    <span v-show="txStatus(item) == 'unknown'">Unknown Transaction Status</span>
                    <span v-show="txStatus(item) == 'syncing'">Indexing Transaction...</span>
                </v-tooltip>
                <Hash-Link :type="'transaction'" :hash="item.hash" :xsHash="true" :key="item.hash"/>
            </div>
        </template>
        <template v-slot:item.method="{ item }">
            <Method-Details-Chip v-if="item.data.length > 2" :transaction="item" />
        </template>
        <template v-slot:item.timestamp="{ item }">
            <div class="my-2 text-left">
                {{ $dt.shortDate(item.timestamp) }}<br>
                <small class="text-caption text-medium-emphasis">{{ $dt.fromNow(item.timestamp) }}</small>
            </div>
        </template>
        <template v-slot:item.from="{ item }">
            <template v-if="dense">
                <div class="my-2 text-left">
                    From: <Hash-Link :type="'address'" :hash="item.from" /><br>
                    <span v-if="item.to">To: <Hash-Link :type="'address'" :hash="item.to" :withTokenName="false" :withName="true" :contract="item.contract" /></span>
                    <span v-else-if="item.receipt && item.receipt.contractAddress">Created: <Hash-Link :contract="item.receipt?.createdContract" :type="'address'" :hash="item.receipt.contractAddress" :withTokenName="false" :withName="true" /></span>
                </div>
            </template>
            <template v-else>
                <v-chip size="x-small" class="mr-2" v-if="item.from && item.from === currentAddress">self</v-chip>
                <Hash-Link :type="'address'" :hash="item.from" :key="item.hash"/>
            </template>
        </template>
        <template v-slot:item.blockNumber="{ item }">
            <router-link class="block-number-link" :to="'/block/' + item.blockNumber" :contract="item.contract">{{ commify(item.blockNumber) }}</router-link>
        </template>
        <template v-slot:item.to="{ item }">
            <v-chip size="x-small" class="mr-2" v-if="item.to && item.to === currentAddress">self</v-chip>
            <template v-if="!item.to && item.receipt?.contractAddress">Created: </template>
            <Hash-Link :type="'address'" :hash="item.to || item.receipt?.contractAddress" :withTokenName="false" :withName="true" :contract="item.contract || item.receipt?.createdContract" :key="item.hash"/>
        </template>
        <template v-slot:item.value="{ item }">
            {{ $fromWei(item.value, 'ether', currentWorkspaceStore.chain.token, false, 4) }}
        </template>
        <template v-slot:item.fee="{ item }">
            <span v-if="item.receipt">{{ $fromWei(getGasPriceFromTransaction(item) * (item.gas || item.receipt.gasUsed), 'ether', currentWorkspaceStore.chain.token, false, 4) }}</span>
        </template>
    </v-data-table-server>
</template>
<script setup>
import { ethers } from '@armchain-ethersv6/ethers';
import { shallowRef, ref, onMounted, onUnmounted, inject, defineEmits, watch } from 'vue';

import HashLink from './HashLink.vue';
import MethodDetailsChip from './MethodDetailsChip.vue';

import { useCurrentWorkspaceStore } from '@/stores/currentWorkspace';
import { getGasPriceFromTransaction } from '@/lib/utils';
import { commify } from '../lib/bigNumberShim';

const props = defineProps({
    currentAddress: String,
    dense: Boolean,
    blockNumber: String,
    address: String,
    withCount: Boolean,
    totalCount: Number,
    batchNumber: Number
});
const emit = defineEmits(['listUpdated']);

const currentWorkspaceStore = useCurrentWorkspaceStore();
const $server = inject('$server');
const $pusher = inject('$pusher');

const currentOptions = ref({ page: 1, itemsPerPage: 10, sortBy: [{ key: 'timestamp', order: 'desc' }] });
const transactions = shallowRef([]);
const transactionCount = ref(0);
const loading = ref(false);
const lastUpdatedAt = ref(0);
let pusherUnsubscribe = ref(null);
const headers = shallowRef([]);
const DEBOUNCING_DELAY = 3000;

const getTransactions = ({ page, itemsPerPage, sortBy }) => {
    if (loading.value)
        return;

    lastUpdatedAt.value = Date.now();
    loading.value = true;

    if (!page || !itemsPerPage || !sortBy || !sortBy.length)
        return loading.value = false;

    currentOptions.value = { page, itemsPerPage, sortBy };

    const query = getQuery(page, itemsPerPage, sortBy);

    query.then(({ data }) => {
        transactions.value = data.items;
        if (data.total)
            transactionCount.value = data.total;
        else
            transactionCount.value = data.items.length == currentOptions.value.itemsPerPage ?
                (currentOptions.value.page * data.items.length) + 1 :
                currentOptions.value.page * data.items.length;

        emit('listUpdated');
    })
    .catch(console.log)
    .finally(() => loading.value = false);
};

const getQuery = (page, itemsPerPage, sortBy) => {
    if (props.blockNumber)
        return $server.getBlockTransactions(props.blockNumber, { page, itemsPerPage, orderBy: sortBy[0].key, order: sortBy[0].order }, !props.dense && !!props.withCount);
    else if (props.address)
        return $server.getAddressTransactions(props.address, { page, itemsPerPage, orderBy: sortBy[0].key, order: sortBy[0].order }, !props.dense && !!props.withCount);
    else if (props.batchNumber)
        return $server.getOrbitBatchTransactions(props.batchNumber, { page, itemsPerPage, orderBy: sortBy[0].key, order: sortBy[0].order }, !props.dense && !!props.withCount);
    else
        return $server.getTransactions({ page, itemsPerPage, orderBy: sortBy[0].key, order: sortBy[0].order }, !props.dense && !!props.withCount);
};

const rowClasses = (item) => {
    if (item.state == 'syncing')
        return 'isSyncing'
};

const txStatus = (item) => {
    if (!item) return 'unknown';

    if (item.state == 'syncing') return 'syncing';

    if (!item.receipt) return 'unknown';

    const receipt = item.receipt;
    if (receipt.status !== null && receipt.status !== undefined)
        return receipt.status ? 'succeeded' : 'failed';

    if (receipt.root && receipt.root != '0x' && parseInt(receipt.cumulativeGasUsed) >= parseInt(receipt.gasUsed))
        return 'succeeded';

    return 'failed';
};

watch(currentOptions, (newOptions, oldOptions) => {
    if (JSON.stringify(newOptions) !== JSON.stringify(oldOptions))
        getTransactions(newOptions);
}, { deep: false });

onMounted(() => {
    currentOptions.value.sortBy = [{ key: props.blockNumber ? 'timestamp' : 'blockNumber', order: 'desc' }];

    if (props.dense)
        headers.value = [
            { title: 'Txn Hash', key: 'hash', align: 'start' },
            { title: 'Mined On', key: 'timestamp' },
            { title: 'From', key: 'from' }
        ];
    else
        headers.value = [
            { title: 'Txn Hash', key: 'hash', align: 'start' },
            { title: 'Method', key: 'method', sortable: false },
            { title: 'Block', key: 'blockNumber', sortable: !props.blockNumber },
            { title: 'Mined On', key: 'timestamp' },
            { title: 'From', key: 'from' },
            { title: 'To', key: 'to' },
            { title: 'Value', key: 'value' },
            { title: 'Fee', key: 'fee', sortable: false }
        ];

    console.log('[TransactionsList] Setting up WebSocket subscription for new transactions');
    pusherUnsubscribe.value = $pusher.onNewTransaction(transaction => {
        console.log('[TransactionsList] onNewTransaction fired with data:', transaction);
        if (lastUpdatedAt.value && Date.now() - lastUpdatedAt.value < DEBOUNCING_DELAY)
            return;

        if (props.blockNumber) {
            if (transaction.blockNumber == props.blockNumber) {
                getTransactions(currentOptions.value);
            }
        }
        else if (props.address) {
            if (transaction.from == props.address || transaction.to == props.address) {
                getTransactions(currentOptions.value);
            }
        }
        else {
            getTransactions(currentOptions.value);
        }
    }, props.address);

    // Also listen for global events from RpcConnector
    const handleGlobalNewTransaction = (event) => {
        console.log('[TransactionsList] Global new transaction event received - refreshing transactions');
        const transaction = event.detail;
        
        if (lastUpdatedAt.value && Date.now() - lastUpdatedAt.value < DEBOUNCING_DELAY)
            return;

        if (props.blockNumber) {
            if (transaction.blockNumber == props.blockNumber) {
                getTransactions(currentOptions.value);
            }
        }
        else if (props.address) {
            if (transaction.from == props.address || transaction.to == props.address) {
                getTransactions(currentOptions.value);
            }
        }
        else {
            getTransactions(currentOptions.value);
        }
    };

    window.addEventListener('ethernal:newTransaction', handleGlobalNewTransaction);
    
    // Store the event listener for cleanup
    window._transactionsListGlobalListener = handleGlobalNewTransaction;
});

onUnmounted(() => {
    if (pusherUnsubscribe.value) {
        if (typeof pusherUnsubscribe.value.unbind === 'function') {
            pusherUnsubscribe.value.unbind();
        } else if (typeof pusherUnsubscribe.value === 'function') {
            pusherUnsubscribe.value();
        }
        pusherUnsubscribe.value = null;
    }
    
    // Clean up global event listener
    if (window._transactionsListGlobalListener) {
        window.removeEventListener('ethernal:newTransaction', window._transactionsListGlobalListener);
        window._transactionsListGlobalListener = null;
    }
});

</script>
<style scoped>
/* Table Styling */
.transactions-list-table :deep(.v-data-table__tr) {
    transition: background-color 0.2s ease;
}

.transactions-list-table :deep(.v-data-table__tr:hover) {
    background-color: rgba(var(--v-theme-primary), 0.04) !important;
}

.transactions-list-table :deep(.v-data-table-header__content) {
    font-weight: 700;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--text-secondary);
}

.transactions-list-table :deep(td) {
    padding-top: 16px !important;
    padding-bottom: 16px !important;
    border-bottom: 1px solid rgba(var(--v-border-color), 0.08) !important;
}

.transactions-list-table :deep(.isSyncing) {
    font-style: italic;
    opacity: 0.6;
}

/* Block Number Link */
.block-number-link {
    text-decoration: none;
    color: var(--text-secondary);
    font-weight: 500;
    font-size: 0.875rem;
    transition: color 0.2s ease;
}

.block-number-link:hover {
    color: rgb(var(--v-theme-primary));
}

/* Status Icons */
.transactions-list-table :deep(.text-success) {
    color: #10b981 !important;
}

.transactions-list-table :deep(.text-error) {
    color: #ef4444 !important;
}

.transactions-list-table :deep(.text-grey) {
    color: #9ca3af !important;
}
</style>
