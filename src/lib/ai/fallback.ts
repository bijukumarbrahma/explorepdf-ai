import { APICallError, NoObjectGeneratedError, NoOutputGeneratedError } from "ai";

function failure(error: unknown) {
  const api = APICallError.isInstance(error) ? error : undefined;
  const blocked = NoObjectGeneratedError.isInstance(error) && error.finishReason === "content-filter";
  const incomplete = NoObjectGeneratedError.isInstance(error) || NoOutputGeneratedError.isInstance(error);
  return { status: api?.statusCode, blocked, incomplete, retryable: api?.isRetryable };
}

// One shared deadline and at most two attempts, including structured-output retries.
export async function runWithFallback<T>(request: AbortSignal, run: (backup: boolean, signal: AbortSignal) => Promise<T>) {
  const signal = AbortSignal.any([request, AbortSignal.timeout(45000)]);
  signal.throwIfAborted();
  try {
    return await run(false, signal);
  } catch (error) {
    signal.throwIfAborted();
    const { status, blocked, incomplete, retryable } = failure(error);
    if (blocked || (status !== 429 && !retryable && !incomplete)) throw error;
    console.warn("Using backup for generation", { status, incomplete });
    return run(true, signal);
  }
}

export function serviceError(error: unknown) {
  const { status, blocked, incomplete } = failure(error);
  console.warn("Generation failed", { status, blocked, incomplete });
  const fail = (error: string, status: number) => Response.json({ error }, { status });
  if (blocked) return fail("This content could not be processed. Try a different PDF.", 422);
  if (status === 429) return fail("Usage limit reached. Please try again later.", 429);
  if (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name)) {
    return fail("Processing stopped or timed out. Please try again.", 504);
  }
  if (incomplete) return fail("The response was incomplete. Please try again.", 502);
  return fail("This tool is temporarily unavailable. Please try again later.", 503);
}
