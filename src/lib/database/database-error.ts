const unavailableCodes = new Set(["P1001", "P1002", "P1017", "P2024"]);

export const databaseUnavailableMessage = "The portal can’t reach its database right now. Please try again shortly.";

export function isDatabaseUnavailable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  return ("code" in error && typeof error.code === "string" && unavailableCodes.has(error.code)) ||
    ("errorCode" in error && typeof error.errorCode === "string" && unavailableCodes.has(error.errorCode)) ||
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
