<template>
    <v-app :style="styles">
        <v-overlay persistent class="d-flex justify-center align-center" :model-value="isOverlayActive" scrim="primary" :opacity="0.2">
            <v-progress-circular
                indeterminate
                size="64"
                color="primary"
            ></v-progress-circular>
        </v-overlay>

        <v-overlay persistent class="d-flex justify-center align-center" :model-value="isWalletConnecting" scrim="primary" :opacity="0.2">
        </v-overlay>

        <v-system-bar height="40" v-if="banner" class="d-flex justify-start font-weight-bold" color="primary">
            <div v-html="banner"></div>
        </v-system-bar>

        <component :is="appBarComponent" :styles="styles" @toggleMenu="toggleMenu" v-if="canDisplaySides"></component>

        <MainNavBar
            v-if="canDisplaySides"
            :styles="styles"
            :logo="logo"
            :ethereum="ethereum"
            :links="links"
            :prAuthToken="prAuthToken"
            :mobile="$vuetify.display.mobile"
            v-model:drawer="drawer"
        />

        <Migrate-Explorer-Modal ref="migrateExplorerModal" v-if="explorerToken || justMigrated" />
        <Demo-Explorer-Migration-Modal ref="demoExplorerMigrationModal" />
        <Onboarding-Modal ref="onboardingModal" />
        <Browser-Sync-Explainer-Modal ref="browserSyncExplainerModal" v-if="currentWorkspaceStore.browserSyncEnabled" />

        <v-main>
            <router-view :key="$route.fullPath" />
            <BackToTop />
        </v-main>

        <PrivateExplorerFooter v-if="canDisplaySides && isPrivateExplorer" />
        <PublicExplorerFooter v-else-if="canDisplaySides" />
    </v-app>
</template>

<script setup>
import { ref, shallowRef, computed, defineComponent, onMounted, onBeforeUnmount, inject } from 'vue';
import { useTheme } from 'vuetify';
import WebFont from 'webfontloader';
import detectEthereumProvider from '@metamask/detect-provider';
import { useCurrentWorkspaceStore } from './stores/currentWorkspace';
import { useEnvStore } from './stores/env';
import { useExplorerStore } from './stores/explorer';
import { useUserStore } from './stores/user';
import OnboardingModal from './components/OnboardingModal';
import BrowserSyncExplainerModal from './components/BrowserSyncExplainerModal';
import MigrateExplorerModal from './components/MigrateExplorerModal';
import DemoExplorerMigrationModal from './components/DemoExplorerMigrationModal';
import MainNavBar from './components/MainNavBar';
import RpcConnector from './components/RpcConnector.vue';
import PrivateExplorerFooter from './components/PrivateExplorerFooter.vue';
import PublicExplorerFooter from './components/PublicExplorerFooter.vue';
import BackToTop from './components/BackToTop.vue';

// Pinia stores
const currentWorkspaceStore = useCurrentWorkspaceStore();
const envStore = useEnvStore();
const explorerStore = useExplorerStore();
const userStore = useUserStore();

const theme = useTheme();

// Data refs
const appBarComponent = shallowRef(defineComponent({ template: '<v-container fluid></v-container>' }));
const prAuthToken = ref(null);
const styles = ref({});
const logo = ref(null);
const links = ref([]);
const banner = ref(null);
const isOverlayActive = ref(false);
const isWalletConnecting = ref(false);
const ethereum = ref(null);
const drawer = ref(false);

// Modal refs
const migrateExplorerModal = ref();
const demoExplorerMigrationModal = ref();
const onboardingModal = ref();
const browserSyncExplainerModal = ref();

const $server = inject('$server');
const $pusher = inject('$pusher');

// Computed properties
const canDisplaySides = computed(() => {
    return (
        !isOverlayActive.value
    );
});
const explorerToken = computed(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('explorerToken');
});
const justMigrated = computed(() => {
    const params = new URLSearchParams(window.location.search);
    return !!params.get('justMigrated');
});
const isPrivateExplorer = computed(() => {
    return false;
});

// Methods
function handleClickEvent(event) {
    if (event.target.matches('a[data-vue-action="openMigrationModal"]')) {
        const jwtToken = event.target.getAttribute('data-jwt');
        demoExplorerMigrationModal.value.open(jwtToken);
    }
}

function migrateExplorer() {
    $server.getExplorerFromToken(explorerToken.value)
        .then(({ data }) => {
            isOverlayActive.value = false;
            migrateExplorerModal.value.open({
                explorerId: data.id,
                explorerToken: explorerToken.value
            });
        })
        .catch(error => {
            alert(error.response && error.response.data || 'Error while setting up explorer. Please try generating another demo.');
            document.location.href = '/transactions';
        });
}

function toggleMenu() {
    drawer.value = !drawer.value;
}

function launchOnboarding() {
    isOverlayActive.value = false;
    onboardingModal.value.open();
}

function updateTabInfo(logoUrl, name) {
    if (logoUrl) {
        const favicon = document.getElementById('favicon');
        favicon.href = logoUrl;
    }
    document.title = name;
}

function setupPublicExplorer(explorer) {
    console.log("explorer obj", explorer);
    
    const currentPath = window.location.pathname;
    if (currentPath == '/auth')
        return window.location.assign('/overview');

        explorerStore.updateExplorer(explorer);
    if (explorer.themes) {
        const lightTheme = explorer.themes.light || {};
        const font = explorer.themes.font;
        if (explorer.themes.logo)
            logo.value = explorer.themes.logo;
        updateTabInfo(explorer.themes.favicon, explorer.name);
        if (explorer.themes.links)
            links.value = explorer.themes.links;
        if (explorer.themes.banner)
            banner.value = explorer.themes.banner;
        const customThemeKeys = Object.keys(lightTheme);

        const customTheme = { ...theme.global.current.value.colors };
        if (customThemeKeys.length) {
            customThemeKeys.forEach((key) => {
                switch (key) {
                    case 'background':
                        customTheme.background = lightTheme[key];
                        break;
                    default:
                        customTheme[key] = lightTheme[key];
                }
            });

            // Only copy the primary color to dark theme, but make it lighter for better contrast in dark mode
            const primaryColor = customTheme.primary;
            const lighterPrimaryColor = lightenColor(primaryColor, 15); // Lighten by 15%

            theme.themes.value = {
                ...theme.themes.value,
                light: {
                    dark: false,
                    variables: theme.global.current.value.variables,
                    colors: customTheme
                },
                dark: {
                    dark: true,
                    variables: theme.themes.value.dark.variables,
                    colors: {
                        ...theme.themes.value.dark.colors,
                        primary: lighterPrimaryColor,
                        accent: customTheme.primary
                    }
                }
            };
        }
        if (font)
            WebFont.load({
                fontactive: () => {
                    styles.value['fontFamily'] = font;
                },
                google: {
                    families: [`${font}:100,300,400,500,700,900&display=swap`]
                }
            });
    }
    initWorkspace({
        firebaseUserId: explorer.admin && explorer.admin.firebaseUserId,
        public: explorer.workspace.public,
        name: explorer.workspace.name,
        networkId: explorer.chainId,
        rpcServer: explorer.rpcServer,
        storageEnabled: explorer.workspace.storageEnabled,
        erc721LoadingEnabled: explorer.workspace.erc721LoadingEnabled,
        statusPageEnabled: explorer.workspace.statusPageEnabled,
        id: explorer.workspace.id,
        defaultAccount: explorer.workspace.defaultAccount,
        gasPrice: explorer.workspace.gasPrice,
        gasLimit: explorer.workspace.gasLimit,
        functions: explorer.workspace.functions,
        packages: explorer.workspace.packages,
        tracing: explorer.workspace.tracing,
        orbitConfig: explorer.workspace.orbitConfig
    });
}

function initWorkspace(workspace) {

    console.log("explorer id",workspace.id);
    currentWorkspaceStore.updateCurrentWorkspace(workspace);
    userStore.updateUser({ onboarded: true, firebaseUserId: workspace && workspace.firebaseUserId });
    $pusher.init();
    isOverlayActive.value = false;
    appBarComponent.value = RpcConnector;
}

function lightenColor(hex, percent) {
    hex = hex.replace('#', '');
    let r = parseInt(hex.substr(0, 2), 16) / 255;
    let g = parseInt(hex.substr(2, 2), 16) / 255;
    let b = parseInt(hex.substr(4, 2), 16) / 255;
    let cmin = Math.min(r, g, b);
    let cmax = Math.max(r, g, b);
    let delta = cmax - cmin;
    let h = 0;
    let s = 0;
    let l = 0;
    if (delta === 0) h = 0;
    else if (cmax === r) h = ((g - b) / delta) % 6;
    else if (cmax === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
    l = (cmax + cmin) / 2;
    s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
    l = Math.min(1, l * (1 + percent / 100));
    let c = (1 - Math.abs(2 * l - 1)) * s;
    let x = c * (1 - Math.abs((h / 60) % 2 - 1));
    let m = l - c / 2;
    let r1, g1, b1;
    if (0 <= h && h < 60) {
        [r1, g1, b1] = [c, x, 0];
    } else if (60 <= h && h < 120) {
        [r1, g1, b1] = [x, c, 0];
    } else if (120 <= h && h < 180) {
        [r1, g1, b1] = [0, c, x];
    } else if (180 <= h && h < 240) {
        [r1, g1, b1] = [0, x, c];
    } else if (240 <= h && h < 300) {
        [r1, g1, b1] = [x, 0, c];
    } else {
        [r1, g1, b1] = [c, 0, x];
    }
    const toHex = (n) => {
        const hex = Math.round((n + m) * 255).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

onMounted(() => {
    document.addEventListener('click', handleClickEvent);
    detectEthereumProvider().then(provider => {
        if (!provider || provider !== window.ethereum) return;
        ethereum.value = provider;
    });
    isOverlayActive.value = true;
    if (localStorage.getItem('ssoApiToken'))
        localStorage.removeItem('ssoApiToken');
    $server.searchExplorer(window.location.host)
        .then(({ data }) => {
            if (data.explorer) {
                console.log("data.explorer: ",data);
                
                envStore.setMainDomain(data.explorer.mainDomain || window.location.host);
                setupPublicExplorer(data.explorer);
            } else {
                envStore.setMainDomain(window.location.host);
                // No explorer found; just render UI and let pages handle empty state
                isOverlayActive.value = false;
                appBarComponent.value = RpcConnector;
            }
        })
        .catch(error => {
            console.log('error', error);
            envStore.setMainDomain(window.location.host);
            
            // Initialize single-tenant workspace if no explorer found
            if (envStore.singleTenantRpc) {
                initWorkspace({
                    firebaseUserId: null,
                    public: envStore.singleTenantPublic,
                    name: envStore.singleTenantName,
                    networkId: envStore.singleTenantChainId,
                    rpcServer: envStore.singleTenantRpc,
                    storageEnabled: true,
                    erc721LoadingEnabled: true,
                    statusPageEnabled: false,
                    id: 1, // Single tenant workspace ID
                    defaultAccount: null,
                    gasPrice: null,
                    gasLimit: null,
                    functions: [],
                    packages: [],
                    tracing: false,
                    orbitConfig: null
                });
            } else {
                isOverlayActive.value = false;
                appBarComponent.value = RpcConnector;
            }
        });
});

onBeforeUnmount(() => {
    document.removeEventListener('click', handleClickEvent);
});
</script>

<style>
/* Import modern font */
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;800&display=swap');

/* Global smooth scrolling */
html {
    scroll-behavior: smooth;
}

/* Modern font stack */
body, .v-application {
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    letter-spacing: -0.01em;
}

/* Global link styles */
a:not(.v-list-item) {
    color: rgb(var(--v-theme-primary));
    transition: opacity 0.2s ease;
}

a:not(.v-list-item):hover {
    opacity: 0.8;
}

.v-system-bar a {
    color: rgb(var(--v-theme-base)) !important;
}

/* Container styles */
.custom-logo-wrapper {
    text-align: center;
}

.v-container {
    max-width: 1400px;
}

.custom-logo {
    padding-top: 10px;
    max-width: 250px;
    max-height: 50px;
    text-align: center;
    vertical-align: middle;
    border: none;
}

/* App bar styles */
.v-app-bar {
    display: flex;
    justify-content: center;
    background-color: white !important;
    transition: box-shadow 0.3s ease;
}

.v-app-bar.top-bar {
    border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.v-app-bar .v-container {
    flex: none;
    width: 100%;
    padding: 0 16px;
}

/* Page transition animations */
.v-main {
    min-height: 100vh;
}

.v-main > div {
    animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* Improved focus states for accessibility */
*:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
    border-radius: 4px;
}

/* Better loading states */
.v-progress-circular {
    transition: all 0.3s ease;
}

/* Card hover effects */
.v-card:not(.v-card--disabled) {
    transition: transform 0.2s ease, box-shadow 0.2s ease;
}

/* Smooth transitions for all buttons */
.v-btn {
    transition: all 0.2s ease !important;
}

/* Skeleton loader smooth appearance */
.v-skeleton-loader {
    animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
    0%, 100% {
        opacity: 1;
    }
    50% {
        opacity: 0.6;
    }
}

/* Better divider visibility */
.v-divider {
    opacity: 0.12;
}

/* Improved selection colors */
::selection {
    background-color: rgba(var(--v-theme-primary), 0.2);
    color: var(--text-primary);
}

/* Custom scrollbar for webkit browsers */
::-webkit-scrollbar {
    width: 10px;
    height: 10px;
}

::-webkit-scrollbar-track {
    background: rgba(var(--v-border-color), 0.05);
}

::-webkit-scrollbar-thumb {
    background: rgba(var(--v-border-color), 0.2);
    border-radius: 5px;
}

::-webkit-scrollbar-thumb:hover {
    background: rgba(var(--v-border-color), 0.3);
}

/* Dark theme adjustments */
.v-theme--dark::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.05);
}

.v-theme--dark::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.15);
}

.v-theme--dark::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.25);
}
</style>
