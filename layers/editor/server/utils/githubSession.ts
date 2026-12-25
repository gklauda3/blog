import type { H3Event } from 'h3'

// The GitHub token of the sign-in. It lives in the encrypted session cookie
// and leaves the server only towards GitHub.

// The part of the session that is readable on the server only.
export interface StoredTokens {
  accessToken: string
  refreshToken?: string
  // Point in time in milliseconds; missing for tokens without expiry.
  expiresAt?: number
}

interface TokenResponse {
  access_token?: string
  refresh_token?: string
  expires_in?: number
}

// A token counts as expired this much earlier, so that it does not lapse on the way.
const EXPIRY_MARGIN_MS = 60_000

export function tokensFromResponse(tokens: TokenResponse): StoredTokens {
  if (!tokens.access_token) throw new Error('GitHub did not return a token.')
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: tokens.expires_in ? Date.now() + tokens.expires_in * 1000 : undefined
  }
}

// A refresh token is valid only once. If several requests expire at the same
// time, they therefore share one refresh instead of invalidating each other's
// token. This holds per process; across several instances a request can
// lose, then the user signs in again.
const refreshing = new Map<string, Promise<StoredTokens>>()

async function refresh(refreshToken: string): Promise<StoredTokens> {
  const config = useRuntimeConfig().oauth.github
  const tokens = await $fetch<TokenResponse>(String(config.tokenURL), {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: String(config.clientId),
      client_secret: String(config.clientSecret),
      refresh_token: refreshToken
    })
  })
  return tokensFromResponse(tokens)
}

/** The valid token of the session; refreshes it if it has expired. Without a sign-in 401. */
export async function freshAccessToken(event: H3Event): Promise<string> {
  const session = await requireUserSession(event)
  const stored = session.secure as StoredTokens | undefined
  if (!stored?.accessToken) throw createError({ statusCode: 401, statusMessage: 'Not signed in' })

  if (!stored.expiresAt || stored.expiresAt - EXPIRY_MARGIN_MS > Date.now()) return stored.accessToken

  const expired = async () => {
    await clearUserSession(event)
    return createError({ statusCode: 401, statusMessage: 'Session expired' })
  }
  const refreshToken = stored.refreshToken
  if (!refreshToken) throw await expired()

  let job = refreshing.get(refreshToken)
  if (!job) {
    job = refresh(refreshToken).finally(() => refreshing.delete(refreshToken))
    refreshing.set(refreshToken, job)
  }
  try {
    const next = await job
    await setUserSession(event, { secure: next })
    return next.accessToken
  } catch {
    throw await expired()
  }
}
