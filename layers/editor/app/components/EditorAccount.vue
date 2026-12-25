<script setup lang="ts">
// Shows as whom the editor works, or that it only reads without a repository.
const { t } = useI18n()
const { configured, user, signOut } = useEditorSession()

async function leave() {
  await signOut()
  await navigateTo('/admin/login')
}
</script>

<template>
  <UBadge
    v-if="!configured"
    color="warning"
    variant="subtle"
    :title="t('editor.account.readOnlyHint')"
  >
    {{ t('editor.account.readOnly') }}
  </UBadge>
  <div
    v-else
    class="flex items-center gap-1"
  >
    <span
      v-if="user"
      class="max-w-40 truncate text-muted"
    >{{ user.login }}</span>
    <UButton
      color="neutral"
      variant="ghost"
      size="sm"
      icon="i-lucide-log-out"
      :title="t('editor.account.signOut')"
      :aria-label="t('editor.account.signOut')"
      @click="leave"
    />
  </div>
</template>
