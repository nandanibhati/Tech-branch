// For background, fire-and-forget operations (auto-logging a sale order, auto-restocking a
// returned device, ...) where a transient failure — a dropped connection, a momentary 401
// while a session token refreshes, anything that isn't a real data problem — shouldn't
// immediately surface as a user-facing alert. One retry after a short pause absorbs that kind
// of blip; if it fails twice in a row, something's actually wrong and worth surfacing.
export async function withRetry<T>(fn: () => Promise<T>, attempts = 2, delayMs = 800): Promise<T> {
  let lastErr: unknown
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn()
    } catch (err) {
      lastErr = err
      if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
  throw lastErr
}
