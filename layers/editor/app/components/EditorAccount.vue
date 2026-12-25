<script setup lang="ts">
// Shows as whom the editor works, or that it only reads without a repository.
defineProps<{
  // In the collapsed menu there is only room for an icon.
  collapsed?: boolean
}>()

const { t } = useI18n()
const { configured, user, signOut } = useEditorSession()

async function leave() {
  await signOut()
  await navigateTo('/admin/login')
}
</script>

<template>
  <UTooltip
    v-if="!configured"
    :text="t('editor.account.readOnlyHint')"
  >
    <UBadge
      color="warning"
      variant="subtle"
      icon="i-lucide-eye"
      class="justify-center"
      tabindex="0"
    >
      <span :class="{ 'sr-only': collapsed }">{{ t('editor.account.readOnly') }}</span>
    </UBadge>
  </UTooltip>
  <div
    v-else
    class="flex items-center gap-1"
    :class="{ 'justify-center': collapsed }"
  >
    <span
      v-if="user && !collapsed"
      class="min-w-0 flex-1 truncate px-2.5 text-muted"
    >{{ user.login }}</span>
    <UTooltip :text="user ? t('editor.account.signOutAs', { name: user.login }) : t('editor.account.signOut')">
      <UButton
        color="neutral"
        variant="ghost"
        size="sm"
        icon="i-lucide-log-out"
        :aria-label="user ? t('editor.account.signOutAs', { name: user.login }) : t('editor.account.signOut')"
        @click="leave"
      />
    </UTooltip>
  </div>
</template>
