// What the editor's session contains about the signed-in user (nuxt-auth-utils).
// The token lives in the protected part of the session, see server/utils/githubSession.ts.
declare module '#auth-utils' {
  interface User {
    login: string
    name: string
    avatarUrl: string
  }
}

export {}
