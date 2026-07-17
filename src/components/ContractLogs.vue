<template>
    <v-data-table-server
        class="hide-table-count"
        :loading="loading"
        :items="logs"
        :items-length="logCount"
        :sort-by="[{ key: currentOptions.orderBy, order: currentOptions.order }]"
        :must-sort="true"
        :sort-desc="true"
        :headers="headers"
        no-data-text="No logs available"
        items-per-page-text="Rows per page:"
        last-icon=""
        first-icon=""
        :items-per-page-options="[
            { value: 10, title: '10' },
            { value: 25, title: '25' },
            { value: 100, title: '100' }
        ]"
        item-key="id"
        @update:options="getContractLogs">
        <template v-slot:loading>
            <div class="d-flex justify-center align-center pa-4">
                <v-progress-circular
                    size="24"
                    width="3"
                    indeterminate
                    color="primary"
                    class="mr-3"
                ></v-progress-circular>
                Loading contract logs...
            </div>
        </template>
        <template v-slot:item.log="{ item }">
            <!-- Decoded Event Display for Contract Logs -->
            <div v-if="item.decodedEventName" class="decoded-event-compact">
                <!-- Event Name -->
                <div class="event-name mb-2">
                    <v-chip color="primary" variant="outlined" size="small" class="font-weight-medium">
                        {{ item.decodedEventName }}
                    </v-chip>
                </div>
                
                <!-- Event Signature -->
                <div class="event-signature mb-2">
                    <div class="text-caption text-grey-darken-1 mb-1">Signature:</div>
                    <code class="text-caption">{{ item.decodedEventSignature }}</code>
                </div>
                
                <!-- Event Arguments (Compact) -->
                <div v-if="item.decodedEventArgs && Object.keys(item.decodedEventArgs).length > 0" class="event-args-compact">
                    <div class="text-caption text-grey-darken-1 mb-1">Args:</div>
                    <div class="args-compact">
                        <div 
                            v-for="(value, key) in item.decodedEventArgs" 
                            :key="key" 
                            class="arg-compact mb-1"
                        >
                            <span class="arg-name text-primary font-weight-medium">{{ key }}:</span>
                            <code class="arg-value text-caption ml-1">{{ value }}</code>
                        </div>
                    </div>
                </div>
                
                <!-- Raw Data (if present) -->
                <div v-if="item.data && item.data !== '0x'" class="raw-data-compact mt-2">
                    <div class="text-caption text-grey-darken-1 mb-1">Data:</div>
                    <code class="text-caption">{{ item.data }}</code>
                </div>
            </div>
            
            <!-- Fallback to original TransactionEvent component -->
            <TransactionEvent v-else :log="item" :self="true" :short="true" />
        </template>
        <template v-slot:item.timestamp="{ item }">
            <div class="my-2 text-left">
                {{ $dt.shortDate(item.receipt.transaction.timestamp) }}<br>
                <small class="text-caption text-medium-emphasis">{{ $dt.fromNow(item.receipt.transaction.timestamp) }}</small>
            </div>
        </template>
        <template v-slot:item.transactionHash="{ item }">
            <HashLink :type="'transaction'" :hash="item.receipt.transactionHash" />
        </template>
        <template v-slot:item.blockNumber="{ item }">
            <router-link class="text-decoration-none" :to="'/block/' + item.receipt.blockNumber">{{ item.receipt.blockNumber }}</router-link>
        </template>
    </v-data-table-server>
</template>

<script setup>
import { ref, watch, onUnmounted, inject, onMounted } from 'vue';
import HashLink from './HashLink.vue';
import TransactionEvent from './TransactionEvent.vue';

const props = defineProps({
    address: {
        type: String,
        required: true
    }
});

const loading = ref(true);
const logs = ref([]);
const pusherChannelHandler = ref(null);
const headers = [
    { title: 'Method', key: 'log', sortable: false, 'max-width': '300' },
    { title: 'Transaction Hash', key: 'transactionHash', sortable: false },
    { title: 'Block', key: 'blockNumber' },
    { title: 'Emitted On', key: 'timestamp' }
];

const $server = inject('$server');
const $pusher = inject('$pusher');
const $dt = inject('$dt');
const logCount = ref(0);
const currentOptions = ref({
    page: 1,
    itemsPerPage: 10,
    sortBy: [{ key: 'blockNumber', order: 'desc' }]
});

const getContractLogs = ({ page, itemsPerPage, sortBy } = {}) => {
    loading.value = true;

    if (!page || !itemsPerPage || !sortBy || !sortBy.length) {
        loading.value = false;
        return;
    }

    currentOptions.value = {
        page,
        itemsPerPage,
        orderBy: sortBy[0].key,
        order: sortBy[0].order
    };

    $server.getContractLogs(props.address, currentOptions.value)
        .then(({ data }) => {
            console.log("logs", data);
            
            logs.value = data.items;
            const currentPageCount = currentOptions.value.page * data.items.length;
            logCount.value = data.items.length === currentOptions.value.itemsPerPage ? 
                Math.max(currentPageCount + 1, data.items.length) : 
                Math.max(currentPageCount, data.items.length);
        })
        .catch((error) => console.log(error))
        .finally(() => loading.value = false);
};

watch(() => props.address, () => {
    if (currentOptions.value) {
        getContractLogs(currentOptions.value);
    }
});

onMounted(() => {
    // Initial load
    getContractLogs(currentOptions.value);

    pusherChannelHandler.value = $pusher.onNewContractLog(
        () => getContractLogs(currentOptions.value),
        props.address
    );
});

onUnmounted(() => {
    if (pusherChannelHandler.value && pusherChannelHandler.value.unbind) {
        pusherChannelHandler.value.unbind();
    }
});
</script>

<style scoped>
/* Compact Decoded Event Display Styling */
.decoded-event-compact .event-name {
  border-bottom: 1px solid rgba(var(--v-theme-outline), 0.2);
  padding-bottom: 4px;
}

.decoded-event-compact .event-signature {
  padding: 6px;
  background-color: rgba(var(--v-theme-primary), 0.05);
  border-radius: 3px;
  border-left: 2px solid rgb(var(--v-theme-primary));
}

.decoded-event-compact .arg-compact {
  padding: 4px 6px;
  background-color: rgba(var(--v-theme-surface-variant), );
  border-radius: 3px;
  border-left: 2px solid rgb(var(--v-theme-primary));
}

.decoded-event-compact .arg-name {
  color: rgb(var(--v-theme-primary));
}

.decoded-event-compact .arg-value {
  font-family: 'Roboto Mono', monospace;
  color: rgb(var(--v-theme-on-surface));
  word-break: break-all;
}

.decoded-event-compact .raw-data-compact {
  padding: 4px 6px;
  background-color: rgba(var(--v-theme-surface-variant), );
  border-radius: 3px;
  border-left: 2px solid rgb(var(--v-theme-grey));
}

.decoded-event-compact code {
  background-color: rgba(var(--v-theme-surface-variant),);
  padding: 1px 4px;
  border-radius: 2px;
  color: rgb(var(--v-theme-primary));
  font-family: 'Roboto Mono', monospace;
}
</style>
