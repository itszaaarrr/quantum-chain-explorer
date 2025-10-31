<template>
    <v-container fluid class="nft-collections-page">
        <!-- Page Header -->
        <div class="page-header mb-6">
            <div class="d-flex align-center mb-2">
                <v-icon size="28" color="primary" class="mr-3">mdi-image-multiple-outline</v-icon>
                <h1 class="page-title">NFT Collections</h1>
            </div>
            <p class="page-subtitle">Browse all ERC-721 NFT collections</p>
        </div>

        <v-card class="nft-card" elevation="0">
            <v-card-text>
                <v-data-table-server
                    class="hide-table-count"
                    :loading="loading"
                    :items="tokens"
                    :items-length="tokenCount"
                    :headers="headers"
                    :sort-by="[{ key: currentOptions.orderBy, order: currentOptions.order }]"
                    :must-sort="true"
                    :sort-desc="true"
                    items-per-page-text="Rows per page:"
                    no-data-text="No ERC-721 collections found"
                    last-icon=""
                    first-icon=""
                    :items-per-page-options="[
                        { value: 10, title: '10' },
                        { value: 25, title: '25' },
                        { value: 100, title: '100' }
                    ]"
                    item-key="address"
                    @update:options="getTokens">
                    <template v-slot:item.address="{ item }">
                        <Hash-Link :type="'token'" :hash="item.address" :contract="item" />
                    </template>
                    <template v-slot:item.tokenName="{ item }">
                        {{ item.tokenName }}
                    </template>
                    <template v-slot:item.tokenSymbol="{ item }">
                        {{ item.tokenSymbol }}
                    </template>
                    <template v-slot:item.tokenTotalSupply="{ item }">
                        {{ item.tokenTotalSupply ? parseInt(item.tokenTotalSupply).toLocaleString() : 'N/A' }}
                    </template>
                    <template v-slot:item.tags="{ item }">
                        <v-chip v-for="(pattern, idx) in item.patterns" :key="idx" size="x-small" color="success" class="mr-2">
                            {{ formatContractPattern(pattern) }}
                        </v-chip>
                    </template>
                </v-data-table-server>
            </v-card-text>
        </v-card>
    </v-container>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import HashLink from '@/components/HashLink.vue';
import { formatContractPattern } from '@/lib/utils';
import { inject } from 'vue';

// Inject dependencies
const $pusher = inject('$pusher');
const $server = inject('$server');

// Reactive state
const loading = ref(true);
const tokens = ref([]);
const tokenCount = ref(0);
const currentOptions = ref({ 
    page: 1, 
    itemsPerPage: 10, 
    orderBy: 'timestamp', 
    order: 'desc', 
    pattern: 'erc721' 
});

// Table headers
const headers = [
    { title: 'Address', key: 'address' },
    { title: 'Name', key: 'tokenName' },
    { title: 'Symbol', key: 'tokenSymbol' },
    { title: 'Total Supply', key: 'tokenTotalSupply' },
    { title: '', key: 'tags', sortable: false }
];

// Methods
const getTokens = async ({ page, itemsPerPage, sortBy } = {}) => {
    loading.value = true;

    if (!page || !itemsPerPage || !sortBy || !sortBy.length) {
        loading.value = false;
        return;
    }

    if (currentOptions.value.page === page && 
        currentOptions.value.itemsPerPage === itemsPerPage && 
        currentOptions.value.sortBy === sortBy[0].key && 
        currentOptions.value.sort === sortBy[0].order) {
        loading.value = false;
        return;
    }

    const options = {
        page,
        itemsPerPage,
        orderBy: sortBy[0].key,
        order: sortBy[0].order,
        pattern: 'erc721'
    };

    try {
        const { data } = await $server.getContracts(options);
        tokens.value = data.items;
        tokenCount.value = data.items.length === currentOptions.value.itemsPerPage
            ? (currentOptions.value.page * data.items.length) + 1
            : currentOptions.value.page * data.items.length;
    } catch (error) {
        console.log(error);
    } finally {
        loading.value = false;
    }
};

// Lifecycle hooks
let newNftPusherHandler = null;
let destroyedContractPusherHandler = null;

onMounted(() => {
    newNftPusherHandler = $pusher.onNewNft(() => getTokens(currentOptions.value));
    destroyedContractPusherHandler = $pusher.onDestroyedContract(() => getTokens(currentOptions.value));
});

onUnmounted(() => {
    if (newNftPusherHandler) {
        newNftPusherHandler.unbind();
    }
    if (destroyedContractPusherHandler) {
        destroyedContractPusherHandler.unbind();
    }
});
</script>

<style scoped>
.nft-collections-page {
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

/* NFT Card */
.nft-card {
    background: rgba(255, 255, 255, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(var(--v-border-color), 0.18);
    border-radius: 16px !important;
    overflow: hidden;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
}

.v-theme--dark .nft-card {
    background: rgba(30, 30, 30, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
}

/* Mobile Responsive */
@media (max-width: 960px) {
    .nft-collections-page {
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
}
</style>
