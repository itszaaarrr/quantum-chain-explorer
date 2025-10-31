<template>
    <v-container fluid class="contracts-page">
        <!-- Page Header -->
        <div class="page-header mb-6">
            <div class="d-flex align-center mb-2">
                <v-icon size="28" color="primary" class="mr-3">mdi-file-document-outline</v-icon>
                <h1 class="page-title">Contracts</h1>
            </div>
            <p class="page-subtitle">Manage and view all smart contracts</p>
        </div>

        <v-card class="contracts-card" elevation="0">
            <v-card-text>
                <template v-if="envStore.isAdmin">
                    <v-alert class="mb-4" v-if="removedContract" density="compact" text type="success">Contract at address <b>{{ removedContract }}</b> has been successfully removed.</v-alert>
                    <v-alert class="mb-4" density="compact" text v-show="!canImport" type="warning">Free plan users are limited to 10 synced contracts. Remove some contracts or <Upgrade-Link @goToBilling="goToBilling" :emit="true"><span class="text-white text-decoration-underline font-weight-bold">upgrade</span></Upgrade-Link> to the Premium plan for more.</v-alert>
                    <Import-Contract-Modal ref="importContractModal" />
                    <Remove-Contract-Confirmation-Modal @refresh="getContracts" ref="removeContractConfirmationModal" />
                </template>
                <v-data-table-server
                    class="hide-table-count"
                    :loading="loading"
                    :items="contracts"
                    :items-length="contractCount"
                    :headers="headers"
                    :sort-by="currentOptions.sortBy"
                    :must-sort="true"
                    :sort-desc="true"
                    items-per-page-text="Rows per page:"
                    last-icon=""
                    first-icon=""
                    :items-per-page-options="[
                        { value: 10, title: '10' },
                        { value: 25, title: '25' },
                        { value: 100, title: '100' }
                    ]"
                    item-key="address"
                    @update:options="getContracts">
                    <template v-slot:top v-if="envStore.isAdmin">
                        <div class="d-flex justify-end">
                            <v-btn max-width="175" size="small" variant="flat" color="primary" class="mr-2" @click="openImportContractModal()">
                                <v-icon size="small" class="mr-1">mdi-import</v-icon>Import Contract
                            </v-btn>
                        </div>
                    </template>
                    <template v-slot:no-data>
                        No contracts found
                    </template>
                    <template v-slot:item.tags="{ item }">
                        <v-chip v-for="(pattern, idx) in item.patterns" :key="idx" size="x-small" color="success" class="mr-2">
                            {{ formatContractPattern(pattern) }}
                        </v-chip>
                    </template>
                    <template v-slot:item.address="{ item }">
                        <Hash-Link :type="'address'" :hash="item.address" :contract="item" />
                    </template>
                    <template v-slot:item.timestamp="{ item }">
                        <template v-if="item.creationTransaction">
                            <v-tooltip location="top" :open-delay="150" color="grey-darken-3">
                                <template v-slot:activator="{ props }">
                                    <span v-bind="props">
                                        {{ $dt.shortDate(item.timestamp) }}
                                    </span>
                                </template>
                                {{ $dt.fromNow(item.timestamp) }}
                            </v-tooltip>
                        </template>
                    </template>
                    <template v-slot:item.actions="{ item }" v-if="envStore.isAdmin">
                        <v-btn variant="text" icon="mdi-delete" color="error" size="x-small" @click="openRemoveContractConfirmationModal(item.address)"></v-btn>
                    </template>
                </v-data-table-server>
            </v-card-text>
        </v-card>
    </v-container>
</template>
<script>
import { mapStores } from 'pinia';
import { useCurrentWorkspaceStore } from '@/stores/currentWorkspace';
import { useUserStore } from '@/stores/user';
import { useEnvStore } from '@/stores/env';
import ImportContractModal from './ImportContractModal.vue';
import HashLink from './HashLink.vue';
import UpgradeLink from './UpgradeLink.vue';
import RemoveContractConfirmationModal from './RemoveContractConfirmationModal.vue';
import { formatContractPattern } from '@/lib/utils';

export default {
    name: 'Contracts',
    components: {
        HashLink,
        ImportContractModal,
        UpgradeLink,
        RemoveContractConfirmationModal
    },
    data: () => ({
        loading: true,
        contracts: [],
        contractCount: 0,
        headers: [
            {
                title: 'Address',
                key: 'address'
            },
            {
                title: 'Name',
                key: 'name'
            },
            {
                title: 'Deployed On',
                key: 'timestamp'
            },
            {
                title: '',
                key: 'tags',
                sortable: false
            },
            {
                title: '',
                key: 'actions',
                sortable: false
            }
        ],
        currentOptions: { page: 1, itemsPerPage: 10, sortBy: [{ key: 'timestamp', order: 'desc' }] },
        newContractPusherHandler: null,
        destroyedContractPusherHandler: null
    }),
    mounted() {
        if (this.envStore.isAdmin)
            this.headers.push({ text: '', value: 'remove' });

        this.newContractPusherHandler = this.$pusher.onNewContract(() => this.getContracts(this.currentOptions), this);
        this.destroyedContractPusherHandler = this.$pusher.onDestroyedContract(() => this.getContracts(this.currentOptions), this);
    },
    destroyed() {
        this.newContractPusherHandler.unbind(null, null, this);
        this.destroyedContractPusherHandler.unbind(null, null, this);
    },
    methods: {
        getContracts({ page, itemsPerPage, sortBy }) {
            this.loading = true;

            if (!page || !itemsPerPage || !sortBy || !sortBy.length)
                return this.loading = false;

            this.currentOptions = {
                page,
                itemsPerPage,
                sortBy
            };

            this.$server.getContracts({ page, itemsPerPage, orderBy: sortBy[0].key, order: sortBy[0].order })
                .then(({ data }) => {
                    this.contracts = data.items;
                    this.contractCount = data.items.length == this.currentOptions.itemsPerPage ?
                        (this.currentOptions.page * data.items.length) + 1 :
                        this.currentOptions.page * data.items.length;
                })
                .catch(console.log)
                .finally(() => this.loading = false);
        },
        formatContractPattern,
        openRemoveContractConfirmationModal(address) {
            this.$refs.removeContractConfirmationModal
                .open({ address: address, workspace: this.currentWorkspaceStore.name });
        },
        openImportContractModal() {
            this.$refs.importContractModal
                .open({ contractsCount: this.contracts.length })
                .then(() => this.getContracts(this.currentOptions));
        },
        goToBilling() {
            this.$router.push({ path: '/settings', query: { tab: 'billing' }});
        },
    },
    computed: {
        ...mapStores(
            useCurrentWorkspaceStore,
            useUserStore,
            useEnvStore
        ),
        canImport() {
            return this.currentWorkspaceStore.public || this.contracts.length < 10 || this.userStore.plan != 'free';
        },
        removedContract() {
            return this.$route.query.removedContract ? this.$route.query.removedContract : null;
        }
    }
}
</script>

<style scoped>
.contracts-page {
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

/* Contracts Card */
.contracts-card {
    background: rgba(255, 255, 255, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(var(--v-border-color), 0.18);
    border-radius: 16px !important;
    overflow: hidden;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
}

.v-theme--dark .contracts-card {
    background: rgba(30, 30, 30, 0.8) !important;
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
}

/* Mobile Responsive */
@media (max-width: 960px) {
    .contracts-page {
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
