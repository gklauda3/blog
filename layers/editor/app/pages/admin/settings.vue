<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { StoredSettings } from '../../composables/useSettingsStore'

// The settings of the blog: a form for `content/settings.yml`. Saving writes
// the whole file as one commit.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()

const store = useSettingsStore()
const { data: loaded, error: loadError } = await useAsyncData('admin-settings', () => store.loadSettings())

if (loadError.value || !loaded.value) {
  throw createError({ statusCode: 502, statusMessage: t('editor.settings.notLoadable'), message: loadError.value?.message, fatal: true })
}

const draft = ref<SettingsDraft>(loaded.value.draft)
// The version of the file the form is based on.
const stored = ref<StoredSettings>(loaded.value.stored)

function problemText(problem: SettingsProblem): string {
  if (problem.kind === 'postsPerPage') return t('editor.settings.problems.postsPerPage')
  if (problem.kind === 'icon') return t('editor.settings.problems.icon')
  if (problem.kind === 'url') return t('editor.settings.problems.url')
  return t('editor.settings.problems.required')
}

// The same rules decide whether Save is possible and which fields show a message.
const problems = computed(() => settingsProblems(draft.value))
function validate(): FormError[] {
  return problems.value.map(problem => ({ name: problem.field, message: problemText(problem) }))
}

const { dirty, saving, saveHint, saveDisabled, save } = useDraftSession({
  draft,
  canSave: store.canSave,
  problem: () => problems.value.length ? t('editor.settings.problems.summary', { count: problems.value.length }, problems.value.length) : undefined,
  async save(snapshot) {
    stored.value = await store.saveSettings(snapshot, stored.value)
  }
})

// A file that already breaks a rule shows it at once, not only after the
// field was touched: Save is switched off, and the form has to say why.
const form = useTemplateRef('form')
onMounted(() => {
  if (problems.value.length) form.value?.validate({ silent: true })
})

const menuName = (row: MenuEntry, index: number) => row.label
  ? t('editor.settings.menu.rowNamed', { position: index + 1, label: row.label })
  : t('editor.settings.menu.row', { position: index + 1 })
const channelName = (row: ChannelEntry, index: number) => row.label
  ? t('editor.settings.channels.rowNamed', { position: index + 1, label: row.label })
  : t('editor.settings.channels.row', { position: index + 1 })

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.settings') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.common.settings')">
    <template #title-trailing>
      <span
        v-if="dirty"
        class="shrink-0 font-normal text-muted"
      >· {{ t('editor.post.unsaved') }}</span>
    </template>

    <template #actions>
      <UTooltip :text="saveHint">
        <span>
          <UButton
            icon="i-lucide-save"
            size="sm"
            :loading="saving"
            :disabled="saveDisabled"
            @click="save"
          >
            {{ t('editor.common.save') }}
          </UButton>
        </span>
      </UTooltip>
    </template>

    <ViewOnlyNotice />

    <!-- Enter in a field does what the Save button does. -->
    <UForm
      ref="form"
      :state="draft"
      :validate="validate"
      class="grid max-w-3xl gap-8"
      @submit="save"
    >
      <section
        class="grid gap-4"
        aria-labelledby="settings-general"
      >
        <h2
          id="settings-general"
          class="text-base font-semibold text-highlighted"
        >
          {{ t('editor.settings.general') }}
        </h2>

        <UFormField
          name="title"
          :label="t('editor.settings.fields.title')"
          required
        >
          <UInput
            v-model="draft.title"
            class="w-full"
          />
        </UFormField>

        <UFormField
          name="tagline"
          :label="t('editor.settings.fields.tagline')"
          :help="t('editor.settings.fields.taglineHelp')"
        >
          <UInput
            v-model="draft.tagline"
            class="w-full"
          />
        </UFormField>

        <UFormField
          name="url"
          :label="t('editor.settings.fields.url')"
          :help="t('editor.settings.fields.urlHelp')"
        >
          <UInput
            v-model="draft.url"
            type="url"
            placeholder="https://example.org"
            spellcheck="false"
            class="w-full"
          />
        </UFormField>

        <UFormField
          name="headerImage"
          :label="t('editor.settings.fields.headerImage')"
        >
          <MediaField v-model="draft.headerImage" />
        </UFormField>

        <UFormField
          name="icon"
          :label="t('editor.settings.fields.siteIcon')"
          :help="t('editor.settings.fields.siteIconHelp', { size: MEDIA_MAX_EDGE })"
        >
          <MediaField v-model="draft.icon" />
        </UFormField>

        <UFormField
          name="postsPerPage"
          :label="t('editor.settings.fields.postsPerPage')"
          :help="t('editor.settings.fields.postsPerPageHelp')"
          required
        >
          <UInputNumber
            v-model="draft.postsPerPage"
            :min="1"
            :step="1"
            class="w-32"
          />
        </UFormField>

        <UFormField
          name="footer"
          :label="t('editor.settings.fields.footer')"
          :help="t('editor.settings.fields.footerHelp')"
        >
          <UInput
            v-model="draft.footer"
            class="w-full"
          />
        </UFormField>
      </section>

      <section
        class="grid gap-3"
        aria-labelledby="settings-menu"
      >
        <h2
          id="settings-menu"
          class="text-base font-semibold text-highlighted"
        >
          {{ t('editor.settings.menu.title') }}
        </h2>
        <p class="text-muted">
          {{ t('editor.settings.menu.help') }}
        </p>

        <EditorRowList
          v-model="draft.menu"
          :create="() => ({ label: '', to: '' })"
          :add-label="t('editor.settings.menu.add')"
          :empty-text="t('editor.settings.menu.empty')"
          :row-name="menuName"
        >
          <template #default="{ row, index }">
            <UFormField
              :name="`menu.${index}.label`"
              :label="t('editor.settings.fields.label')"
              required
            >
              <UInput
                v-model="row.label"
                class="w-full"
              />
            </UFormField>
            <UFormField
              :name="`menu.${index}.to`"
              :label="t('editor.settings.fields.target')"
              required
            >
              <UInput
                v-model="row.to"
                placeholder="/about"
                class="w-full"
              />
            </UFormField>
          </template>
        </EditorRowList>
      </section>

      <section
        class="grid gap-3"
        aria-labelledby="settings-channels"
      >
        <h2
          id="settings-channels"
          class="text-base font-semibold text-highlighted"
        >
          {{ t('editor.settings.channels.title') }}
        </h2>
        <p class="text-muted">
          {{ t('editor.settings.channels.help') }}
        </p>

        <EditorRowList
          v-model="draft.channels"
          :create="() => ({ label: '', icon: '', to: '' })"
          :add-label="t('editor.settings.channels.add')"
          :empty-text="t('editor.settings.channels.empty')"
          :row-name="channelName"
        >
          <template #default="{ row, index }">
            <UFormField
              :name="`channels.${index}.label`"
              :label="t('editor.settings.fields.label')"
              required
            >
              <UInput
                v-model="row.label"
                class="w-full"
              />
            </UFormField>
            <UFormField
              :name="`channels.${index}.icon`"
              :label="t('editor.settings.fields.icon')"
              required
            >
              <!-- The icon as the site will show it, as soon as the name has the right form. -->
              <UInput
                v-model="row.icon"
                placeholder="i-simple-icons-mastodon"
                spellcheck="false"
                class="w-full"
              >
                <template #leading>
                  <UIcon
                    :name="ICON_NAME_PATTERN.test(row.icon) ? row.icon : 'i-lucide-circle-dashed'"
                    class="size-4"
                    aria-hidden="true"
                  />
                </template>
              </UInput>
            </UFormField>
            <UFormField
              :name="`channels.${index}.to`"
              :label="t('editor.settings.fields.target')"
              required
            >
              <UInput
                v-model="row.to"
                type="url"
                placeholder="https://"
                class="w-full"
              />
            </UFormField>
          </template>
        </EditorRowList>
        <p class="text-muted">
          {{ t('editor.settings.channels.iconHelp') }}
        </p>
      </section>
    </UForm>
  </AdminPanel>
</template>
