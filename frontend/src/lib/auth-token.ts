const AUTH_TOKEN_KEY = "techbranch:auth-token"
const CACHED_USER_KEY = "techbranch:cached-user"

// "Remember me" decides which storage backs the token: localStorage survives
// browser restarts, sessionStorage clears when the tab/browser closes. Checked
// (the default) uses localStorage; unchecked uses sessionStorage.
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(AUTH_TOKEN_KEY) ?? sessionStorage.getItem(AUTH_TOKEN_KEY)
}

export function setAuthToken(token: string, remember = true) {
  if (remember) {
    localStorage.setItem(AUTH_TOKEN_KEY, token)
    sessionStorage.removeItem(AUTH_TOKEN_KEY)
  } else {
    sessionStorage.setItem(AUTH_TOKEN_KEY, token)
    localStorage.removeItem(AUTH_TOKEN_KEY)
  }
}

// True when the token is in localStorage (i.e. "remember me" was checked at login) —
// lets other cached data (like the user object) mirror the same storage choice.
export function isTokenRemembered(): boolean {
  if (typeof window === "undefined") return false
  return localStorage.getItem(AUTH_TOKEN_KEY) !== null
}

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  sessionStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(CACHED_USER_KEY)
  sessionStorage.removeItem(CACHED_USER_KEY)
}

// A locally-cached copy of the last-known user, used to render optimistically on mount
// instead of showing a blocking "Checking your session…" screen while /api/auth/me
// round-trips — the real verification still happens in the background right after.
export function getCachedUser<T>(): T | null {
  if (typeof window === "undefined") return null
  const raw = localStorage.getItem(CACHED_USER_KEY) ?? sessionStorage.getItem(CACHED_USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function setCachedUser(user: unknown, remember = true) {
  const raw = JSON.stringify(user)
  if (remember) {
    localStorage.setItem(CACHED_USER_KEY, raw)
    sessionStorage.removeItem(CACHED_USER_KEY)
  } else {
    sessionStorage.setItem(CACHED_USER_KEY, raw)
    localStorage.removeItem(CACHED_USER_KEY)
  }
}
