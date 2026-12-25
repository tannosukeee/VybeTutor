/** Waits before each new try, in milliseconds. */
const RETRY_WAITS_MS = [2_000, 6_000];

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Tries again when Gemini is briefly overloaded (503) or asks us to slow down
 * (429). Any other error, such as a rejected key, fails at once.
 */
export async function withRetry<T>(
  request: () => Promise<T>,
  waits: readonly number[] = RETRY_WAITS_MS
): Promise<T> {
  for (const wait of waits) {
    try {
      return await request();
    } catch (error) {
      const status = (error as { status?: unknown } | null)?.status;
      if (status !== 429 && status !== 503) {
        throw error;
      }
      await sleep(wait);
    }
  }
  return request();
}
