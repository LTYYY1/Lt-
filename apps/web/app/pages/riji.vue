<script setup lang="ts">
useHead({title:'生产日记 · 中国物产'})
const route=useRoute()
</script>
<template><SeasonJournal :key="route.fullPath.split('#')[0]" /></template>
