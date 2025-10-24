<template>
    <div class="empty-state-wrapper" :class="{ 'compact': compact }">
        <v-icon 
            :size="compact ? 48 : 64" 
            :color="iconColor" 
            class="empty-state-icon">
            {{ icon }}
        </v-icon>
        <h3 class="empty-state-title">{{ title }}</h3>
        <p v-if="message" class="empty-state-message">{{ message }}</p>
        <slot name="action"></slot>
    </div>
</template>

<script setup>
defineProps({
    icon: {
        type: String,
        default: 'mdi-information-outline'
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        default: ''
    },
    iconColor: {
        type: String,
        default: 'grey'
    },
    compact: {
        type: Boolean,
        default: false
    }
});
</script>

<style scoped>
.empty-state-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 60px 24px;
    min-height: 300px;
}

.empty-state-wrapper.compact {
    padding: 40px 24px;
    min-height: 200px;
}

.empty-state-icon {
    margin-bottom: 24px;
    opacity: 0.6;
    animation: fadeInScale 0.4s ease-out;
}

@keyframes fadeInScale {
    from {
        opacity: 0;
        transform: scale(0.8);
    }
    to {
        opacity: 0.6;
        transform: scale(1);
    }
}

.empty-state-title {
    font-size: 1.25rem;
    font-weight: 700;
    color: var(--text-primary);
    margin-bottom: 8px;
    letter-spacing: -0.01em;
}

.empty-state-wrapper.compact .empty-state-title {
    font-size: 1.125rem;
}

.empty-state-message {
    font-size: 0.9375rem;
    color: var(--text-secondary);
    max-width: 500px;
    line-height: 1.6;
    margin-bottom: 24px;
}

.empty-state-wrapper.compact .empty-state-message {
    font-size: 0.875rem;
    margin-bottom: 16px;
}

/* Mobile Responsive */
@media (max-width: 600px) {
    .empty-state-wrapper {
        padding: 40px 16px;
        min-height: 250px;
    }
    
    .empty-state-wrapper.compact {
        padding: 32px 16px;
        min-height: 180px;
    }
    
    .empty-state-title {
        font-size: 1.125rem;
    }
    
    .empty-state-message {
        font-size: 0.875rem;
    }
}
</style>

