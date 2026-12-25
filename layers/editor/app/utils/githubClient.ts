// Narrow access to the GitHub API: only what the editor needs. Runs in the
// browser and talks to the proxy of the own server (`/api/github`), which
// attaches the token of the session. The browser itself knows no token.

export class GithubError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'GithubError'
  }
}

export interface GithubFile {
  text: string
  sha: string
}

export interface GithubTarget {
  // `owner/name`
  repository: string
  branch: string
}

/** Texts for the errors the client raises itself, in the language of the interface. */
export interface GithubClientMessages {
  unreachable: string
  queryFailed: string
}

function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function decodeBase64Bytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64.replace(/\s/g, ''))
  return Uint8Array.from(binary, char => char.charCodeAt(0))
}

function decodeBase64(base64: string): string {
  return new TextDecoder().decode(decodeBase64Bytes(base64))
}

/** Content of a file as Base64, as the GitHub API expects it. */
export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export interface GithubTreeEntry {
  // Path from the root of the repository
  path: string
  sha: string
  size: number
}

function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/')
}

export function createGithubClient(apiUrl: string, messages: GithubClientMessages) {
  const base = apiUrl.replace(/\/+$/, '')

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Response
    try {
      response = await fetch(`${base}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        body: body ? JSON.stringify(body) : undefined
      })
    } catch {
      throw new GithubError(0, messages.unreachable)
    }
    if (!response.ok) {
      const detail = await response.json().catch(() => null) as { message?: string } | null
      throw new GithubError(response.status, detail?.message ?? response.statusText)
    }
    return (response.status === 204 ? undefined : await response.json()) as T
  }

  return {
    /** All files of a folder with their content in one request. If the folder is missing, the list is empty. */
    async listFiles(target: GithubTarget, dir: string): Promise<Array<{ name: string, text: string }>> {
      const [owner, name] = target.repository.split('/')
      const result = await request<{
        data?: { repository?: { object?: { entries?: Array<{ name: string, object?: { text?: string | null } }> } | null } }
        errors?: Array<{ message: string }>
      }>('POST', '/graphql', {
        query: `query($owner: String!, $name: String!, $expression: String!) {
          repository(owner: $owner, name: $name) {
            object(expression: $expression) {
              ... on Tree { entries { name object { ... on Blob { text } } } }
            }
          }
        }`,
        variables: { owner, name, expression: `${target.branch}:${dir}` }
      })
      if (result.errors?.length) throw new GithubError(400, result.errors[0]?.message ?? messages.queryFailed)
      return (result.data?.repository?.object?.entries ?? [])
        .filter(entry => typeof entry.object?.text === 'string')
        .map(entry => ({ name: entry.name, text: entry.object?.text ?? '' }))
    },

    /** A file with its checksum; `null` if it does not exist. */
    async getFile(target: GithubTarget, path: string): Promise<GithubFile | null> {
      try {
        const file = await request<{ content: string, sha: string }>(
          'GET', `/repos/${target.repository}/contents/${encodePath(path)}?ref=${encodeURIComponent(target.branch)}`
        )
        return { text: decodeBase64(file.content), sha: file.sha }
      } catch (error) {
        if (error instanceof GithubError && error.status === 404) return null
        throw error
      }
    },

    /** Creates a file (without `sha`) or replaces exactly the version with this checksum. */
    async putFile(target: GithubTarget, path: string, text: string, message: string, sha?: string): Promise<string> {
      return await this.putBase64(target, path, encodeBase64(text), message, sha)
    },

    /** Like `putFile`, for binary files: the content already comes as Base64. */
    async putBase64(target: GithubTarget, path: string, content: string, message: string, sha?: string): Promise<string> {
      const result = await request<{ content: { sha: string } }>(
        'PUT', `/repos/${target.repository}/contents/${encodePath(path)}`,
        { message, content, branch: target.branch, ...(sha ? { sha } : {}) }
      )
      return result.content.sha
    },

    /** All files of the branch below a folder, in one request. */
    async listTree(target: GithubTarget, dir: string): Promise<GithubTreeEntry[]> {
      const result = await request<{ tree: Array<{ path: string, type: string, sha: string, size?: number }> }>(
        'GET', `/repos/${target.repository}/git/trees/${encodeURIComponent(target.branch)}?recursive=1`
      )
      const prefix = `${dir.replace(/\/+$/, '')}/`
      return result.tree
        .filter(entry => entry.type === 'blob' && entry.path.startsWith(prefix))
        .map(entry => ({ path: entry.path, sha: entry.sha, size: entry.size ?? 0 }))
    },

    /** Content of a file by its checksum, also for binary files. */
    async getBlob(target: GithubTarget, sha: string, type: string): Promise<Blob> {
      const blob = await request<{ content: string }>('GET', `/repos/${target.repository}/git/blobs/${sha}`)
      return new Blob([decodeBase64Bytes(blob.content)], { type })
    },

    async deleteFile(target: GithubTarget, path: string, message: string, sha: string): Promise<void> {
      await request('DELETE', `/repos/${target.repository}/contents/${encodePath(path)}`, {
        message, sha, branch: target.branch
      })
    }
  }
}

export type GithubClient = ReturnType<typeof createGithubClient>
