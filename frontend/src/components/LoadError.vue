<script setup>
// Says why data could not be loaded. Renders nothing while there is no message.
defineProps({ message: { type: String, default: '' } })
</script>

<template>
  <p v-if="message" role="alert" class="text-sm text-red-600">{{ message }}</p>
</template>
