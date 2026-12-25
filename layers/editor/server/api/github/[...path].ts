// Proxy to the GitHub API. The editor in the browser knows no token: it calls
// this address, and the server attaches the token of the session. Reachable is
// only what the editor needs, and only the configured repository.

const PREFIX = '/api/github'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const repository = config.public.editor.repository
  const url = getRequestURL(event)
  // A host that adds a closing slash to every address must not change the
  // address asked of GitHub.
  const path = url.pathname.slice(PREFIX.length).replace(/\/+$/, '')

  // `..` would lead out of the repository path when fetching.
  const repoPath = `/repos/${repository}`
  const known = path === '/user' || path === '/graphql' || path === repoPath || path.startsWith(`${repoPath}/`)
  if (!repository || !known || /\.\.|%2e|\\/i.test(path)) {
    throw createError({ statusCode: 403, statusMessage: 'Not allowed' })
  }

  // Writing calls only from the own site, not from a foreign one.
  const method = event.method
  if (method !== 'GET') {
    const origin = getRequestHeader(event, 'origin')
    if (!origin || new URL(origin).host !== url.host) {
      throw createError({ statusCode: 403, statusMessage: 'Foreign origin' })
    }
  }

  const token = await freshAccessToken(event)
  const body = method === 'GET' ? undefined : await readRawBody(event)

  let response: Response
  try {
    response = await fetch(`${config.oauth.github.apiURL}${path}${url.search}`, {
      method,
      headers: {
        'Accept': 'application/vnd.github+json',
        'Authorization': `Bearer ${token}`,
        'User-Agent': 'blog-editor',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body
    })
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'GitHub unreachable' })
  }

  // The answers describe the state of the repository at this moment; a
  // stored copy would make the editor compare against an outdated one.
  setResponseHeader(event, 'Cache-Control', 'no-store')
  setResponseStatus(event, response.status)
  if (response.status === 204) return null
  setResponseHeader(event, 'Content-Type', 'application/json; charset=utf-8')
  return await response.text()
})
