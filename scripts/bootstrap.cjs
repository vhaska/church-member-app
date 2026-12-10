const { createDatabaseClient } = require("../src/lib/database/client.cjs");
const { createHash, randomBytes } = require("node:crypto");

/** Provision a congregation and its initial administrator invitation from the command line. */
async function main() {
  const name = process.argv[2]?.trim();
  const email = process.argv[3]?.trim().toLowerCase();
  if (!name || name.length > 100 || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Usage: npm run bootstrap -- "Congregation name" admin@example.org');
    process.exitCode = 1;
    return;
  }
  const db = createDatabaseClient();
  try {
    const code = randomBytes(32).toString("base64url");
    await db.church.create({
      data: {
        name,
        invitations: { create: {
          email,
          digest: createHash("sha256").update(code).digest("hex"),
          role: "ADMIN",
          expiresAt: new Date(Date.now() + 48 * 3600_000),
        } },
      },
    });
    console.log("Private administrator invitation code (expires in 48 hours):", code);
  } catch {
    console.error("Could not provision the congregation. Check the database configuration and migrations.");
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}

void main();
