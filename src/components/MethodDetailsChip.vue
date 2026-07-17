<template>
  <v-tooltip location="top" :open-delay="150" color="grey-darken-1" content-class="tooltip">
    <template v-slot:activator="{ props }">
      <v-chip color="primary" label v-bind="props" size="small" variant="tonal">
        <span class="methodName">{{ getDisplayName(transaction) }}</span>
      </v-chip>
    </template>
    <span :style="{ whiteSpace: getTooltipLabel(transaction)?.includes('(') ? 'pre' : 'inherit' }">{{ getTooltipLabel(transaction) }}</span>
  </v-tooltip>
</template>

<script setup>
const props = defineProps({
  transaction: {
    type: Object,
    required: true
  }
});

const getDisplayName = (transaction) => {
  // Prefer backend-decoded name
  if (transaction.decodedInputData?.methodSignature) {
    const sig = transaction.decodedInputData.methodSignature;
    return sig.split('(')[0];
  }
  if (transaction.methodDetails?.name) return transaction.methodDetails.name;
  return getSighash(transaction);
}

const getTooltipLabel = (transaction) => {
  // Prefer fully built signature from backend
  if (transaction.decodedInputData?.methodSignature) return transaction.decodedInputData.methodSignature;
  if (transaction.methodDetails?.label) return transaction.methodDetails.label;
  return transaction.data;
}

const getSighash = (transaction) => {
  return transaction.data && transaction.data != '0x' ? transaction.data.slice(0, 10) : null;
};
</script>

<style scoped>
.methodName {
  display: block;
  max-width: 11ch;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tooltip {
  opacity: 1!important;
}
</style>
