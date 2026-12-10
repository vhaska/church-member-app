const unavailableCodes = new Set(["P1001", "P1002", "P1017", "P2024"]);

const unavailableDriverKinds = new Set(["DatabaseNotReachable", "ConnectionClosed", "SocketTimeout", "TooManyConnections"]);

/** Recognize connection failures wrapped as raw-query errors without masking SQL failures. */
function rawQueryConnectionFailed(error: object): boolean {
  if (!("code" in error) || error.code !== "P2010" || !("meta" in error)) return false;
  const meta = error.meta as { driverAdapterError?: { cause?: { kind?: string } } } | undefined;
  const kind = meta?.driverAdapterError?.cause?.kind;
  return typeof kind === "string" && unavailableDriverKinds.has(kind);
}

export const databaseUnavailableMessage = "The portal can’t reach its database right now. Please try again shortly.";

/** Distinguish temporary database unavailability from programming and framework errors. */
export function isDatabaseUnavailable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  return ("code" in error && typeof error.code === "string" && unavailableCodes.has(error.code)) ||
    ("errorCode" in error && typeof error.errorCode === "string" && unavailableCodes.has(error.errorCode)) ||
    rawQueryConnectionFailed(error) ||
    // Prisma may omit the code when the first query starts the engine.
    (error instanceof Error && error.name === "PrismaClientInitializationError" &&
      /can't reach database server at/i.test(error.message));
}

export async function withDatabaseFeedback<T>(operation: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await operation();
  } catch (error) {
    if (!isDatabaseUnavailable(error)) throw error;
    return { error: databaseUnavailableMessage };
  }
}
