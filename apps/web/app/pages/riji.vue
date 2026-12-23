<script setup>
definePageMeta({layout:false})
useHead({title:'生产日记 · 中国物产'})
const route=useRoute()
</script>
<template><NuxtLayout v-if="route.query.album||route.query.entry" name="default"><SeasonJournal :key="route.fullPath.split('#')[0]" /></NuxtLayout><FieldChannel v-else/></template>