<template>
    <transition name="fade-slide">
        <v-btn
            v-if="visible"
            @click="scrollToTop"
            class="back-to-top-btn"
            color="primary"
            icon
            size="large"
            elevation="4">
            <v-icon>mdi-chevron-up</v-icon>
        </v-btn>
    </transition>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';

const visible = ref(false);

const checkScroll = () => {
    visible.value = window.scrollY > 300;
};

const scrollToTop = () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
};

onMounted(() => {
    window.addEventListener('scroll', checkScroll);
    checkScroll();
});

onBeforeUnmount(() => {
    window.removeEventListener('scroll', checkScroll);
});
</script>

<style scoped>
.back-to-top-btn {
    position: fixed !important;
    bottom: 32px;
    right: 32px;
    z-index: 99;
    cursor: pointer;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
    transition: all 0.3s ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
    opacity: 0;
    transform: translateY(20px);
}

/* Mobile Responsive */
@media (max-width: 600px) {
    .back-to-top-btn {
        bottom: 20px;
        right: 20px;
    }
}
</style>

