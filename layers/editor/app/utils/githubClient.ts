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
  changedElsewhere: string
}

/** One file of a commit over several files. */
export interface GithubFileChange {
  // Path from the root of the repository
  path: string
  text: string
  // Checksum of the version the change is based on; `undefined` for a new file.
  expectedSha?: string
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
    /**
     * All files of a folder with their content and checksum in one request.
     * If the folder is missing, the list is empty.
     */
    async listFiles(target: GithubTarget, dir: string): Promise<Array<{ name: string, text: string, sha: string }>> {
      const [owner, name] = target.repository.split('/')
      const result = await request<{
        data?: { repository?: { object?: { entries?: Array<{ name: string, oid: string, object?: { text?: string | null } }> } | null } }
        errors?: Array<{ message: string }>
      }>('POST', '/graphql', {
        query: `query($owner: String!, $name: String!, $expression: String!) {
          repository(owner: $owner, name: $name) {
            object(expression: $expression) {
              ... on Tree { entries { name oid object { ... on Blob { text } } } }
            }
          }
        }`,
        variables: { owner, name, expression: `${target.branch}:${dir}` }
      })
      if (result.errors?.length) throw new GithubError(400, result.errors[0]?.message ?? messages.queryFailed)
      return (result.data?.repository?.object?.entries ?? [])
        .filter(entry => typeof entry.object?.text === 'string')
        .map(entry => ({ name: entry.name, text: entry.object?.text ?? '', sha: entry.oid }))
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

    /**
     * Writes several text files as ONE commit, through the Git data API: a
     * blob per file, a tree on top of the current one, a commit, then the
     * branch moves to it. `expectedSha` is the version a change is based on;
     * if the file is a different one by now, nothing is written (status 409).
     * The branch only moves forward: a commit that arrived in between makes
     * GitHub reject the update, and nothing is overwritten. Returns the new
     * checksum per path.
     */
    async commitFiles(target: GithubTarget, changes: GithubFileChange[], message: string): Promise<Map<string, string>> {
      const repo = `/repos/${target.repository}`
      const ref = `heads/${encodePath(target.branch)}`

      const attempt = async () => {
        const head = await request<{ object: { sha: string } }>('GET', `${repo}/git/ref/${ref}`)
        const parent = await request<{ tree: { sha: string } }>('GET', `${repo}/git/commits/${head.object.sha}`)
        const current = await request<{ tree: Array<{ path: string, type: string, sha: string }> }>(
          'GET', `${repo}/git/trees/${parent.tree.sha}?recursive=1`
        )
        for (const change of changes) {
          const existing = current.tree.find(entry => entry.type === 'blob' && entry.path === change.path)
          if (existing?.sha !== change.expectedSha) throw new GithubError(409, messages.changedElsewhere)
        }

        const blobs = await Promise.all(changes.map(change =>
          request<{ sha: string }>('POST', `${repo}/git/blobs`, { content: change.text, encoding: 'utf-8' })
        ))
        const tree = await request<{ sha: string }>('POST', `${repo}/git/trees`, {
          base_tree: parent.tree.sha,
          tree: changes.map((change, index) => ({ path: change.path, mode: '100644', type: 'blob', sha: blobs[index]?.sha }))
        })
        const commit = await request<{ sha: string }>('POST', `${repo}/git/commits`, {
          message, tree: tree.sha, parents: [head.object.sha]
        })
        await request('PATCH', `${repo}/git/refs/${ref}`, { sha: commit.sha, force: false })

        return new Map(changes.map((change, index) => [change.path, blobs[index]?.sha ?? '']))
      }

      // Shortly after a commit GitHub can still answer a read with the state
      // before it. That looks exactly like a change made elsewhere (other
      // checksums, or a branch that cannot be fast-forwarded), so a conflict
      // is only reported once it survives reading again after a pause.
      for (const pause of [1500, 3000]) {
        try {
          return await attempt()
        } catch (error) {
          if (!(error instanceof GithubError) || (error.status !== 409 && error.status !== 422)) throw error
          await new Promise(resolve => setTimeout(resolve, pause))
        }
      }
      return await attempt()
    },

    async deleteFile(target: GithubTarget, path: string, message: string, sha: string): Promise<void> {
      await request('DELETE', `/repos/${target.repository}/contents/${encodePath(path)}`, {
        message, sha, branch: target.branch
      })
    }
  }
}

export type GithubClient = ReturnType<typeof createGithubClient>
