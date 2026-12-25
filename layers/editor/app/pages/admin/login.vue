<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const route = useRoute()
const { t } = useI18n()
const { config, configured, signedIn } = useEditorSession()

// Only targets within the editor, so that the address cannot lead elsewhere.
const nextPath = computed(() => {
  const wanted = String(route.query.next ?? '')
  return wanted.startsWith('/admin') && !wanted.startsWith('/admin/login') ? wanted : '/admin'
})

if (!configured.value || signedIn.value) await navigateTo(nextPath.value, { replace: true })

const problems = computed<Record<string, string>>(() => ({
  account: t('editor.login.errors.account'),
  permission: t('editor.login.errors.permission', { repository: config.repository }),
  setup: t('editor.login.errors.setup'),
  login: t('editor.login.errors.login')
}))
const problem = computed(() => problems.value[String(route.query.error ?? '')])

// The target travels as a cookie over the detour to GitHub and back.
const next = useCookie('editor-next', { path: '/', maxAge: 600, sameSite: 'lax' })
const pending = ref(false)

async function signIn() {
  pending.value = true
  next.value = nextPath.value
  await navigateTo('/auth/github', { external: true })
}

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.login.title') }), robots: 'noindex' })
</script>

<template>
  <div class="mx-auto max-w-md p-4 pt-16">
    <h1 class="mb-1 text-xl font-semibold">
      {{ t('editor.login.title') }}
    </h1>
    <i18n-t
      keypath="editor.login.intro"
      tag="p"
      scope="global"
      class="mb-5 text-muted"
    >
      <template #repository>
        <strong class="text-default">{{ config.repository }}</strong>
      </template>
    </i18n-t>

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :description="problem"
      class="mb-4"
    />

    <UButton
      icon="i-simple-icons-github"
      color="neutral"
      size="lg"
      block
      :loading="pending"
      @click="signIn"
    >
      {{ t('editor.login.signIn') }}
    </UButton>

    <p class="mt-4 text-muted">
      {{ t('editor.login.note') }}
    </p>
  </div>
</template>
