<template>
  <v-card v-if="transaction.decodedInputData && transaction.decodedInputData.methodSignature" class="mb-6">
    <v-card-item>
      <v-card-title class="text-subtitle-1 font-weight-bold d-flex align-center">
        <v-icon class="mr-2" color="primary">mdi-function</v-icon>
        Function Call
      </v-card-title>
    </v-card-item>
    <v-card-text>
      <div class="function-call-container">
        <!-- Method Signature -->
        <div class="method-signature mb-4">
          <v-chip color="primary" variant="outlined" class="font-weight-medium">
            {{ transaction.decodedInputData.methodSignature }}
          </v-chip>
        </div>
        
        <!-- Function Arguments -->
        <div v-if="transaction.decodedInputData.args && Array.isArray(transaction.decodedInputData.args) && transaction.decodedInputData.args.length > 0" class="function-args">
          <div class="text-subtitle-2 font-weight-medium mb-3 text-grey-darken-1">Arguments:</div>
          <div class="args-list">
            <div 
              v-for="(arg, index) in transaction.decodedInputData.args" 
              :key="index" 
              class="arg-item mb-3"
            >
              <div class="arg-header d-flex align-center mb-2">
                <span class="arg-name font-weight-medium text-primary">{{ arg?.name || `arg${index}` }}</span>
                <v-chip size="x-small" color="grey" variant="outlined" class="ml-2">{{ arg?.type || 'unknown' }}</v-chip>
                <v-chip 
                  v-if="arg?.indexed" 
                  size="x-small" 
                  color="orange" 
                  variant="outlined" 
                  class="ml-1"
                >
                  indexed
                </v-chip>
              </div>
              <div class="arg-value">
                <Formatted-Sol-Var 
                  :input="{ type: arg?.type || 'unknown', name: arg?.name || `arg${index}` }" 
                  :value="arg?.data" 
                />
              </div>
            </div>
          </div>
        </div>
        
        <!-- Method ID -->
        <div class="method-id mt-4 pt-3" style="border-top: 1px solid rgba(var(--v-theme-outline), 0.2);">
          <div class="text-caption text-grey-darken-1 mb-1">Method ID:</div>
          <code class="text-body-2">{{ transaction.decodedInputData.methodId }}</code>
        </div>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
import FormattedSolVar from './FormattedSolVar.vue';

const props = defineProps({
  transaction: {
    type: Object,
    required: true
  }
});
</script>

<style scoped>
.function-call-container .method-signature {
  padding: 12px;
  background-color: rgba(var(--v-theme-primary), 0.05);
  border-radius: 8px;
  border-left: 4px solid rgb(var(--v-theme-primary));
}

.function-call-container .arg-item {
  padding: 12px;
  background-color: rgba(var(--v-theme-surface-variant), 0.3);
  border-radius: 6px;
  border-left: 3px solid rgb(var(--v-theme-primary));
}

.function-call-container .arg-header {
  font-size: 0.875rem;
}

.function-call-container .arg-name {
  color: rgb(var(--v-theme-primary));
}

.function-call-container .arg-value {
  font-family: 'Roboto Mono', monospace;
  font-size: 0.875rem;
  color: rgb(var(--v-theme-on-surface));
  word-break: break-all;
}

.function-call-container .method-id {
  font-family: 'Roboto Mono', monospace;
}

.function-call-container code {
  background-color: rgba(var(--v-theme-surface-variant), 0.5);
  padding: 4px 8px;
  border-radius: 4px;
  color: rgb(var(--v-theme-primary));
}
</style>