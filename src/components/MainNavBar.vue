<template>
    <div>
        <!-- Mobile Navigation Drawer -->
        <v-navigation-drawer
            :model-value="drawer"
            @update:model-value="$emit('update:drawer', $event)"
            temporary
            v-if="mobile"
            location="left"
            width="300"
            :class="'theme-background'"
        >
            <v-list>
                <v-list-item>
                    <div class="custom-logo-wrapper mr-4" v-if="logo">
                        <router-link class="text-decoration-none" :to="'/overview'">
                            <img :src="logo" alt="logo" class="custom-logo" />
                        </router-link>
                    </div>
                    <router-link v-else class="text-decoration-none text-h6 text-primary" :to="'/overview'">
                        {{ currentWorkspaceStore.name || 'Armchain' }}
                    </router-link>
                </v-list-item>

                <v-divider class="ma-2"></v-divider>

                <!-- Blockchain Section -->
                <v-list-group value="blockchain">
                    <template v-slot:activator="{ props }">
                        <v-list-item
                            v-bind="props"
                            :color="isBlockchainActive ? 'primary' : undefined">
                            <template v-slot:title>
                                <span class="text-body-1">Blockchain</span>
                            </template>
                        </v-list-item>
                    </template>

                    <v-list-item :to="'/transactions'" title="Transactions" :color="route.path === '/transactions' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Transactions</span>
                        </template>
                    </v-list-item>

                    <v-list-item v-if="currentWorkspaceStore.orbitConfig" :to="'/txsDeposits'" title="Latest L1->L2 Transactions" :color="route.path === '/txsDeposits' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Latest L1->L2 Transactions</span>
                        </template>
                    </v-list-item>

                    <v-list-item v-if="currentWorkspaceStore.orbitConfig" :to="'/txsExit'" title="Latest L2->L1 Transactions" :color="route.path === '/txsExit' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Latest L2->L1 Transactions</span>
                        </template>
                    </v-list-item>

                    <v-list-item v-if="currentWorkspaceStore.tracing" :to="'/txsInternal'" title="Internal Transactions" :color="route.path === '/txsInternal' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Internal Transactions</span>
                        </template>
                    </v-list-item>
                    <v-list-item :to="'/blocks'" title="Blocks" :color="route.path === '/blocks' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Blocks</span>
                        </template>
                    </v-list-item>

                    <v-list-item v-if="currentWorkspaceStore.orbitConfig" :to="'/batches'" title="View Batches" :color="route.path === '/batches' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">View Batches</span>
                        </template>
                    </v-list-item>

                    <v-list-item v-if="explorerStore.displayTopAccounts" :to="'/accounts'" title="Top Accounts" :color="route.path === '/accounts' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Top Accounts</span>
                        </template>
                    </v-list-item>
                    <v-list-item :to="'/contractsVerified'" title="Verified Contracts" :color="route.path === '/contractsVerified' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Verified Contracts</span>
                        </template>
                    </v-list-item>
                    <v-list-item :to="'/contracts'" title="All Contracts" :color="route.path === '/contracts' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">All Contracts</span>
                        </template>
                    </v-list-item>
                </v-list-group>

                <!-- Tokens Section -->
                <v-list-group value="tokens">
                    <template v-slot:activator="{ props }">
                        <v-list-item
                            v-bind="props"
                            :color="isTokensActive ? 'primary' : undefined">
                            <template v-slot:title>
                                <span class="text-body-1">Tokens</span>
                            </template>
                        </v-list-item>
                    </template>
                    <v-list-subheader class="text-primary text-caption font-weight-medium">ERC-20</v-list-subheader>
                    <v-list-item :to="'/toptokens'" title="Top Tokens" :color="route.path === '/toptokens' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Top Tokens</span>
                        </template>
                    </v-list-item>
                    <v-list-item :to="'/tokens'" title="All Tokens" :color="route.path === '/tokens' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">All Tokens</span>
                        </template>
                    </v-list-item>
                    <v-list-item :to="'/tokenstxn'" title="Latest Transfers" :color="route.path === '/tokenstxn' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Latest Transfers</span>
                        </template>
                    </v-list-item>
                    <v-divider class="ma-2"></v-divider>
                    <v-list-subheader class="text-primary text-caption font-weight-medium">NFTs (ERC-721 & ERC-1155)</v-list-subheader>
                    <v-list-item :to="'/nft-top-contracts'" title="Top Tokens" :color="route.path === '/nft-top-contracts' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Top Tokens</span>
                        </template>
                    </v-list-item>
                    <v-list-item :to="'/nfts'" title="All Tokens" :color="route.path === '/nfts' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">All Tokens</span>
                        </template>
                    </v-list-item>
                    <v-list-item :to="'/nft-transfers'" title="Latest Transfers" :color="route.path === '/nft-transfers' ? 'primary' : undefined">
                        <template v-slot:title>
                            <span class="text-body-2">Latest Transfers</span>
                        </template>
                    </v-list-item>
                </v-list-group>

                <v-list-item :to="'/analytics'" title="Charts" :class="{ 'text-primary': route.path === '/analytics' }">
                    <template v-slot:title>
                        <span class="text-body-1">Charts</span>
                    </template>
                </v-list-item>

                <!-- Conditional Items -->
                <v-list-item v-if="explorerStore.isDemo || explorerStore.faucet || (envStore.isAdmin && currentWorkspaceStore.public)" 
                    :to="'/faucet'" title="Faucet" :class="{ 'text-primary': route.path === '/faucet' }">
                    <template v-slot:title>
                        <span class="text-body-1">Faucet</span>
                    </template>
                </v-list-item>

                <v-list-item v-if="explorerStore.isDemo || explorerStore.v2Dex || (envStore.isAdmin && currentWorkspaceStore.public)"
                    :to="'/dex'" title="DEX" :class="{ 'text-primary': route.path === '/dex' }">
                    <template v-slot:title>
                        <span class="text-body-1">DEX</span>
                    </template>
                </v-list-item>

                <v-list-item v-if="explorerStore.isDemo || (envStore.isAdmin && currentWorkspaceStore.public)"
                    :to="'/bridge'" title="Bridge" :class="{ 'text-primary': route.path === '/bridge' }">
                    <template v-slot:title>
                        <span class="text-body-1">Bridge</span>
                    </template>
                </v-list-item>

                <v-list-group v-if="currentWorkspaceStore.orbitConfig" value="more">
                    <template v-slot:activator="{ props }">
                        <v-list-item
                            v-bind="props"
                            :color="isMoreActive ? 'primary' : undefined">
                            <template v-slot:title>
                                <span class="text-body-1">More</span>
                            </template>
                        </v-list-item>
                    </template>
                    <v-list-item to="/messagerelayer" title="L2 to L1 Relayer" :class="{ 'text-primary': route.path === '/messagerelayer' }">
                        <template v-slot:title>
                            <span class="text-body-1">L2 to L1 Relayer</span>
                        </template>
                    </v-list-item>
                </v-list-group>

                <!-- Admin Section -->
                <template v-if="envStore.isAdmin">
                    <v-divider class="ma-2"></v-divider>
                    <v-list-item :to="'/explorers'" title="Public Explorers" :class="{ 'text-primary': route.path.startsWith('/explorers') }">
                        <template v-slot:title>
                            <span class="text-body-1">Public Explorers</span>
                        </template>
                    </v-list-item>
                    <v-list-item :to="'/settings?tab=workspace'" title="Settings" :class="{ 'text-primary': route.path === '/settings' }">
                        <template v-slot:title>
                            <span class="text-body-1">Settings</span>
                        </template>
                    </v-list-item>
                    <v-list-item @click="logOut" title="Logout">
                        <template v-slot:title>
                            <span class="text-body-1 text-error">Logout</span>
                        </template>
                    </v-list-item>
                </template>
                <v-divider class="ma-2"></v-divider>

                <!-- Wallet Section -->
                <v-list-item>
                    <WalletConnector v-if="currentWorkspaceStore.id" :key="2" />
                </v-list-item>
            </v-list>
        </v-navigation-drawer>

        <!-- Desktop Navigation Bar -->
        <v-app-bar height="70" :style="styles" flat :class="['main-nav-bar']" v-if="!mobile">
            <v-container class="d-flex align-center fill-height px-4">
                <div class="d-flex align-center logo-section">
                    <div class="custom-logo-wrapper mr-8" v-if="logo">
                        <router-link class="text-decoration-none" :to="'/overview'">
                            <img :src="logo" alt="logo" class="custom-logo" />
                        </router-link>
                    </div>
                    <router-link v-else class="text-decoration-none explorer-title" :to="'/overview'">
                        {{ currentWorkspaceStore.name || 'Armchain' }}
                    </router-link>
                </div>

                <div class="d-flex align-center fill-height nav-items">
                    <v-menu 
                        v-model="blockchainMenuOpen"
                        open-on-hover 
                        :open-delay="0" 
                        :close-delay="100"
                        :close-on-content-click="false"
                        transition="scroll-y-transition"
                    >
                        <template v-slot:activator="{ props, isActive }">
                            <v-btn 
                                variant="text" 
                                v-bind="props"
                                @mouseleave="blockchainMenuOpen = false"
                                :class="['nav-btn', { 'nav-btn-active': isActive || blockchainMenuOpen || isBlockchainActive }]"
                            >
                                Blockchain
                                <v-icon :icon="isActive ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="small" class="ml-1"></v-icon>
                            </v-btn>
                        </template>
                        <v-list 
                            active-class="router-link-active" 
                            border="opacity-100" 
                            class="border-t-lg border-primary opacity-100 rounded-t-0"
                            @mouseleave="blockchainMenuOpen = false"
                        >
                            <v-list-item :to="'/transactions'" title="Transactions">
                                <template v-slot:title>
                                    <span class="text-body-2">Transactions</span>
                                </template>
                            </v-list-item>

                            <v-list-item v-if="currentWorkspaceStore.orbitConfig" :to="'/txsDeposits'" title="Latest L1->L2 Transactions">
                                <template v-slot:title>
                                    <span class="text-body-2">Latest L1->L2 Transactions</span>
                                </template>
                            </v-list-item>

                            <v-list-item v-if="currentWorkspaceStore.orbitConfig" :to="'/txsExit'" title="Latest L2->L1 Transactions">
                                <template v-slot:title>
                                    <span class="text-body-2">Latest L2->L1 Transactions</span>
                                </template>
                            </v-list-item>

                            <v-list-item v-if="currentWorkspaceStore.tracing" :to="'/txsInternal'" title="Internal Transactions">
                                <template v-slot:title>
                                    <span class="text-body-2">Internal Transactions</span>
                                </template>
                            </v-list-item>
                            <v-divider class="ma-2"></v-divider>

                            <v-list-item :to="'/blocks'" title="Blocks">
                                <template v-slot:title>
                                    <span class="text-body-2">Blocks</span>
                                </template>
                            </v-list-item>

                            <v-list-item v-if="currentWorkspaceStore.orbitConfig" :to="'/batches'" title="Batches">
                                <template v-slot:title>
                                    <span class="text-body-2">View Batches</span>
                                </template>
                            </v-list-item>

                            <v-divider class="ma-2"></v-divider>

                            <v-list-item v-if="explorerStore.displayTopAccounts" :to="'/accounts'" title="Top Accounts">
                                <template v-slot:title>
                                    <span class="text-body-2">Top Accounts</span>
                                </template>
                            </v-list-item>
                            <v-list-item :to="'/contractsVerified'" title="Verified Contracts">
                                <template v-slot:title>
                                    <span class="text-body-2">Verified Contracts</span>
                                </template>
                            </v-list-item>
                            <v-list-item :to="'/contracts'" title="All Contracts">
                                <template v-slot:title>
                                    <span class="text-body-2">All Contracts</span>
                                </template>
                            </v-list-item>
                        </v-list>
                    </v-menu>

                    <v-menu 
                        v-model="tokensMenuOpen"
                        open-on-hover 
                        :open-delay="0" 
                        :close-delay="100"
                        :close-on-content-click="false"
                        transition="scroll-y-transition"
                    >
                        <template v-slot:activator="{ props, isActive }">
                            <v-btn 
                                variant="text" 
                                v-bind="props"
                                @mouseleave="tokensMenuOpen = false"
                                :class="['nav-btn', { 'nav-btn-active': isActive || tokensMenuOpen || isTokensActive }]"
                            >
                                Tokens
                                <v-icon :icon="isActive ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="small" class="ml-1"></v-icon>
                            </v-btn>
                        </template>
                        <v-list 
                            active-class="router-link-active" 
                            border="opacity-100" 
                            class="border-t-lg border-primary opacity-100 rounded-t-0"
                            @mouseleave="tokensMenuOpen = false"
                        >
                            <v-list-subheader class="text-primary text-caption font-weight-medium">ERC-20</v-list-subheader>
                            <v-list-item :to="'/toptokens'" title="Top Tokens">
                                <template v-slot:title>
                                    <span class="text-body-2">Top Tokens</span>
                                </template>
                            </v-list-item>
                            <v-list-item :to="'/tokens'" title="All Tokens">
                                <template v-slot:title>
                                    <span class="text-body-2">All Tokens</span>
                                </template>
                            </v-list-item>
                            <v-list-item :to="'/tokenstxn'" title="Latest Transfers">
                                <template v-slot:title>
                                    <span class="text-body-2">Latest Transfers</span>
                                </template>
                            </v-list-item>

                            <v-divider class="ma-2"></v-divider>

                            <v-list-subheader class="text-primary text-caption font-weight-medium">NFTs (ERC-721 & ERC-1155)</v-list-subheader>
                            <v-list-item :to="'/nft-top-contracts'" title="Top Tokens">
                                <template v-slot:title>
                                    <span class="text-body-2">Top Tokens</span>
                                </template>
                            </v-list-item>
                            <v-list-item :to="'/nfts'" title="All Tokens">
                                <template v-slot:title>
                                    <span class="text-body-2">All Tokens</span>
                                </template>
                            </v-list-item>
                            <v-list-item :to="'/nft-transfers'" title="Latest Transfers">
                                <template v-slot:title>
                                    <span class="text-body-2">Latest Transfers</span>
                                </template>
                            </v-list-item>
                        </v-list>
                    </v-menu>

                    <v-btn 
                        variant="text" 
                        :to="'/analytics'" 
                        :class="['nav-btn', { 'nav-btn-active': route.path === '/analytics' }]"
                    >Charts</v-btn>

                    <!-- Faucet Link -->
                    <v-btn 
                        v-if="explorerStore.isDemo || explorerStore.faucet || (envStore.isAdmin && currentWorkspaceStore.public)"
                        variant="text" 
                        :to="'/faucet'" 
                        :class="['nav-btn', { 'nav-btn-active': route.path === '/faucet' }]"
                    >Faucet</v-btn>

                    <!-- DEX Link -->
                    <v-btn 
                        v-if="explorerStore.isDemo || explorerStore.v2Dex || (envStore.isAdmin && currentWorkspaceStore.public)"
                        variant="text" 
                        :to="'/dex'" 
                        :class="['nav-btn', { 'nav-btn-active': route.path === '/dex' }]"
                    >DEX</v-btn>

                    <!-- Bridge Link -->
                    <v-btn 
                        v-if="explorerStore.isDemo || (envStore.isAdmin && currentWorkspaceStore.public)"
                        variant="text" 
                        :to="'/bridge'" 
                        :class="['nav-btn', { 'nav-btn-active': route.path === '/bridge' }]"
                    >Bridge</v-btn>

                    <v-menu 
                        v-model="moreMenuOpen"
                        open-on-hover 
                        :open-delay="0" 
                        :close-delay="100"
                        :close-on-content-click="false"
                        transition="scroll-y-transition"
                    >
                        <template v-slot:activator="{ props, isActive }">
                            <v-btn
                                v-if="currentWorkspaceStore.orbitConfig"
                                variant="text" 
                                v-bind="props"
                                @mouseleave="moreMenuOpen = false"
                                :class="['nav-btn', { 'nav-btn-active': isActive || moreMenuOpen || isMoreActive }]"
                            >
                                More
                                <v-icon :icon="isActive ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="small" class="ml-1"></v-icon>
                            </v-btn>
                        </template>
                        <v-list 
                            active-class="router-link-active" 
                            border="opacity-100" 
                            class="border-t-lg border-primary opacity-100 rounded-t-0"
                            @mouseleave="moreMenuOpen = false"
                        >
                            <v-list-item :to="'/messagerelayer'" title="L2 to L1 Relayer">
                                <template v-slot:title>
                                    <span class="text-body-2">L2 to L1 Relayer</span>
                                </template>
                            </v-list-item>
                        </v-list>
                    </v-menu>

                    <v-spacer></v-spacer>

                    <!-- Admin Links -->
                    <template v-if="envStore.isAdmin">
                        <v-btn 
                            variant="text" 
                            :to="'/explorers'" 
                            :class="['nav-btn', { 'nav-btn-active': route.path.startsWith('/explorers') }]"
                        >Public Explorers</v-btn>

                        <v-btn 
                            variant="text" 
                            :to="'/settings?tab=workspace'" 
                            :class="['nav-btn', { 'nav-btn-active': route.path === '/settings' }]"
                        >Settings</v-btn>

                        <v-btn 
                            variant="text" 
                            @click="logOut" 
                            class="nav-btn text-error"
                        >Logout</v-btn>
                        
                        <v-divider vertical class="mx-3 opacity-30" style="height: 24px;"></v-divider>
                    </template>

                    <WalletConnector v-if="currentWorkspaceStore.id" :key="2" />
                </div>
            </v-container>
        </v-app-bar>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useCurrentWorkspaceStore } from '../stores/currentWorkspace';
import { useEnvStore } from '../stores/env';
import { useExplorerStore } from '../stores/explorer';
import { useUserStore } from '../stores/user';
import { useRoute } from 'vue-router';
import WalletConnector from './WalletConnector.vue';

// Menu state controls
const blockchainMenuOpen = ref(false);
const tokensMenuOpen = ref(false);
const moreMenuOpen = ref(false);

// Props definition
const props = defineProps({
    styles: {
        type: Object,
        default: () => ({})
    },
    logo: {
        type: String,
        default: null
    },
    ethereum: {
        type: Object,
        default: null
    },
    links: {
        type: Array,
        default: () => []
    },
    prAuthToken: {
        type: String,
        default: null
    },
    mobile: {
        type: Boolean,
        default: false
    },
    drawer: {
        type: Boolean,
        default: false
    }
});

// Define emits
defineEmits(['update:drawer']);

// Store initialization
const currentWorkspaceStore = useCurrentWorkspaceStore();
const envStore = useEnvStore();
const explorerStore = useExplorerStore();
const userStore = useUserStore();

// Add route matching computed properties
const route = useRoute();

const isBlockchainActive = computed(() => {
    const blockchainRoutes = ['/transactions', '/txsInternal', '/blocks', '/txsDeposits', '/txsExit', '/batches', '/contractsVerified', '/contracts', '/accounts'];
    return blockchainRoutes.some(path => route.path === path);
});

const isTokensActive = computed(() => {
    const tokenRoutes = [
        '/tokens', 
        '/toptokens', 
        '/tokenstxn',
        '/nfts',
        '/nft-top-contracts',
        '/nft-transfers'
    ];
    return tokenRoutes.some(path => route.path === path);
});

const isMoreActive = computed(() => {
    const moreRoutes = ['/messagerelayer'];
    return moreRoutes.some(path => route.path === path);
});

const logOut = () => {
    userStore.updateUser(null);
    document.location.reload();
};
</script>

<style scoped>
/* Main Navigation Bar */
.v-app-bar.main-nav-bar {
    background-color: var(--card-background) !important;
    border-bottom: 1px solid rgba(var(--v-border-color), 0.12);
}

.v-theme--dark .v-app-bar.main-nav-bar {
    background-color: #1E1E1E !important;
}

.logo-section {
    flex-shrink: 0;
}

.explorer-title {
    font-size: 1.25rem;
    font-weight: 700;
    color: rgb(var(--v-theme-primary)) !important;
    letter-spacing: -0.02em;
}

.custom-logo {
    max-height: 48px;
    width: auto;
}

/* Navigation Items */
.nav-items {
    gap: 4px;
}

.nav-btn {
    text-transform: none !important;
    font-weight: 600 !important;
    font-size: 0.875rem !important;
    letter-spacing: 0 !important;
    color: var(--text-secondary) !important;
    height: 70px !important;
    border-radius: 0 !important;
    padding: 0 16px !important;
    transition: color 0.2s ease !important;
}

.nav-btn:hover {
    color: rgb(var(--v-theme-primary)) !important;
    background: transparent !important;
}

.nav-btn-active {
    color: rgb(var(--v-theme-primary)) !important;
    position: relative;
}

.nav-btn-active::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 3px;
    background-color: rgb(var(--v-theme-primary));
    border-radius: 2px 2px 0 0;
}

/* Remove all default button overlays and ripples */
.nav-btn::before,
.nav-btn::after:not(.nav-btn-active::after) {
    display: none !important;
}

.nav-btn .v-ripple__container {
    display: none !important;
}

/* Dropdown Menu Styles */
:deep(.v-menu .v-list) {
    background-color: var(--card-background) !important;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15), 0 0 1px rgba(0, 0, 0, 0.1);
    min-width: 220px;
    padding: 8px;
    margin-top: 4px;
}

:deep(.v-theme--dark .v-menu .v-list) {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4), 0 0 1px rgba(0, 0, 0, 0.2);
}

:deep(.v-menu .v-list-item) {
    min-height: 36px;
    padding: 8px 12px;
    font-size: 0.875rem;
    color: var(--text-primary);
    margin: 2px 0;
    border-radius: 6px;
    transition: all 0.2s ease;
}

:deep(.v-menu .v-list-item:hover) {
    background-color: rgba(var(--v-theme-primary), 0.08) !important;
    color: rgb(var(--v-theme-primary)) !important;
}

:deep(.v-menu .v-list-item.router-link-active) {
    color: rgb(var(--v-theme-primary)) !important;
    font-weight: 600;
}

:deep(.v-menu .v-list-subheader) {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--text-secondary);
    padding: 8px 12px 4px;
    min-height: auto;
}

/* Navigation Drawer Styles */
.v-navigation-drawer {
    background-color: var(--card-background) !important;
    color: var(--text-primary);
}

.v-navigation-drawer .v-list {
    background-color: var(--card-background) !important;
    color: var(--text-primary);
}

.v-navigation-drawer .v-list-item {
    min-height: 44px;
    color: var(--text-primary);
}

.v-navigation-drawer .v-list-item:hover,
.v-navigation-drawer .v-list-item.router-link-active {
    color: rgb(var(--v-theme-primary));
}

.v-navigation-drawer .custom-logo {
    max-height: 32px;
}

.v-navigation-drawer .v-list-group__items .v-list-item {
    padding-left: 32px;
}

.v-navigation-drawer .v-list-subheader {
    font-size: 0.75rem;
    min-height: 36px;
    padding: 0 16px;
    color: var(--text-secondary);
}

/* Logo styles */
.custom-logo {
    max-height: 40px;
}

/* Fix for text colors in buttons */
.v-btn.text-default {
    color: var(--text-primary) !important;
}

.v-btn.text-default:hover,
.v-btn.router-link-active {
    color: rgb(var(--v-theme-primary)) !important;
}

/* Opacity adjustments for better contrast in dark mode */
.v-theme--dark .opacity-80 {
    opacity: 0.9 !important;
}

.v-theme--dark .v-menu .v-list {
    box-shadow: rgba(0, 0, 0, 0.3) 0px 0px 5px 0px, rgba(0, 0, 0, 0.2) 0px 0px 1px 0px;
}
</style>
