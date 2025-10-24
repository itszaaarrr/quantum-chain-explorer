<template>
  <v-btn
    icon
    variant="text"
    size="small"
    @click="toggleTheme"
    :title="isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'"
    class="theme-toggle-btn"
  >
    <v-icon size="20">{{ isDarkMode ? 'mdi-weather-sunny' : 'mdi-weather-night' }}</v-icon>
  </v-btn>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useTheme } from 'vuetify';

const theme = useTheme();
const isDarkMode = ref(false);
const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

// Initialize theme state
const initializeTheme = () => {
  /** @type {('light'|'dark'|null)} */
  const savedTheme = localStorage.getItem('theme');
  const validThemes = ['light', 'dark'];
  
  if (savedTheme && validThemes.includes(savedTheme)) {
    // Use validated saved preference
    isDarkMode.value = savedTheme === 'dark';
  } else {
    // Fall back to system preference
    isDarkMode.value = mediaQuery.matches;
  }
  
  applyTheme();
};

// Apply theme changes
const applyTheme = () => {
  const themeName = isDarkMode.value ? 'dark' : 'light';
  theme.global.name.value = themeName;
  localStorage.setItem('theme', themeName);
  
  // Update body class for global theme styles
  if (isDarkMode.value) {
    document.body.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
  }
};

// Toggle theme handler
const toggleTheme = () => {
  isDarkMode.value = !isDarkMode.value;
  applyTheme();
};

// System theme preference handler
const updateThemeFromSystem = (e) => {
  // Only apply system preference if user hasn't explicitly chosen a theme
  if (!localStorage.getItem('theme')) {
    isDarkMode.value = e.matches;
    applyTheme();
  }
};

// Lifecycle hooks
onMounted(() => {
  initializeTheme();
  mediaQuery.addEventListener('change', updateThemeFromSystem);
});

onBeforeUnmount(() => {
  mediaQuery.removeEventListener('change', updateThemeFromSystem);
});
</script>

<style scoped>
.theme-toggle-btn {
  color: var(--text-secondary) !important;
  transition: all 0.3s ease !important;
}

.theme-toggle-btn:hover {
  background-color: rgba(var(--v-theme-primary), 0.08) !important;
  color: rgb(var(--v-theme-primary)) !important;
  transform: rotate(20deg);
}

.theme-toggle-btn :deep(.v-icon) {
  transition: transform 0.3s ease;
}
</style>
