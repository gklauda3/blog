/** The loaded version of `settings.yml`. Both fields are empty without a repository or while the file does not exist. */
export interface StoredSettings {
  raw: string
  sha: string
}

/**
 * Where the editor reads the settings of the blog from and where it writes
 * them to: `settings.yml` in the repository if one is configured, otherwise
 * the build (view only).
 */
export function useSettingsStore() {
  const { contentDir, canSave, target, client, guard } = useContentRepo()
  const blogText = useBlogText()

  const path = `${contentDir}/${SETTINGS_FILE}`

  async function loadSettings(): Promise<{ draft: SettingsDraft, stored: StoredSettings }> {
    if (!canSave.value) {
      const settings = await queryCollection('settings').first()
      return { draft: settingsDraftFromData({ ...settings }), stored: { raw: '', sha: '' } }
    }

    const file = await client().getFile(target.value, path)
    return { draft: settingsDraftFromYaml(file?.text ?? ''), stored: { raw: file?.text ?? '', sha: file?.sha ?? '' } }
  }

  /** Writes the settings as one commit; keys the form does not know stay in the file. */
  async function saveSettings(draft: SettingsDraft, stored: StoredSettings): Promise<StoredSettings> {
    const raw = serializeSettings(draft, stored.raw)
    const sha = await guard(() => client().putFile(target.value, path, raw, blogText('editor.commit.settingsChanged'), stored.sha || undefined))
    return { raw, sha }
  }

  return { canSave, loadSettings, saveSettings }
}
