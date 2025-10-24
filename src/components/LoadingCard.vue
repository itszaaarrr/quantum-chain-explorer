<template>
    <v-card class="loading-card" elevation="0">
        <v-card-text>
            <v-skeleton-loader
                :type="loaderType"
                :class="{ 'animate-pulse': true }"
            ></v-skeleton-loader>
        </v-card-text>
    </v-card>
</template>

<script setup>
defineProps({
    loaderType: {
        type: String,
        default: 'list-item-three-line'
    }
});
</script>

<style scoped>
.loading-card {
    background-color: var(--card-background) !important;
    border: 1px solid rgba(var(--v-border-color), 0.12);
    border-radius: 12px !important;
}

.v-theme--dark .loading-card {
    background-color: #1E1E1E !important;
}

.animate-pulse {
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
</style>

