const { PrismaClient } = require("@prisma/client");

async function main() {
  const db = new PrismaClient();
  try {
    await db.$queryRaw`SELECT 1 FROM "Member" LIMIT 1`;
    await db.$queryRaw`SELECT 1 FROM "LoginThrottle" LIMIT 1`;
    console.log("PostgreSQL is reachable and the portal tables are available.");
  } catch (error) {
    const code = error.errorCode ?? error.code;
    const missingTable = code === "P2010" && error.meta?.code === "42P01";
    if (missingTable) {
      console.error("PostgreSQL is reachable. Run npm run db:deploy to create the portal tables.");
    } else {
      console.error("Could not connect to the portal database. Start PostgreSQL and check DATABASE_URL in .env.");
    }
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}

void main();
