<script setup lang="ts">
// Says once per screen why the writing actions are switched off. The buttons
// themselves explain it in a tooltip, but a disabled button cannot be reached
// with the keyboard.
const { t } = useI18n()
const { configured } = useEditorSession()
</script>

<template>
  <UAlert
    v-if="!configured"
    color="warning"
    variant="subtle"
    icon="i-lucide-eye"
    :title="t('editor.account.readOnly')"
    :description="t('editor.account.readOnlyHint')"
  />
</template>
