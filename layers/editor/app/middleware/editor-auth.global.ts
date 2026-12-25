// The editor demands a sign-in as soon as a repository is configured.
// The preview stays open: it only shows what the editor sends it.
const OPEN_PATHS = ['/admin/login', '/admin/preview']

export default defineNuxtRouteMiddleware((to) => {
  if (!to.path.startsWith('/admin') || OPEN_PATHS.includes(to.path.replace(/\/$/, ''))) return
  if (import.meta.server) return

  const { configured, signedIn } = useEditorSession()
  if (configured.value && !signedIn.value) {
    return navigateTo({ path: '/admin/login', query: { next: to.fullPath } })
  }
})
