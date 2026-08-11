const AUTH_TOKEN_KEY = "techbranch:auth-token"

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

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  sessionStorage.removeItem(AUTH_TOKEN_KEY)
}
