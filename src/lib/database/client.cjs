const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("@prisma/client");

function createDatabaseClient(connectionString = process.env.DATABASE_URL) {
  const url = connectionString ? new URL(connectionString) : undefined;
  const adapter = new PrismaPg(
    { connectionString, connectionTimeoutMillis: 5_000 },
    { schema: url?.searchParams.get("schema") ?? "public" },
  );
  return new PrismaClient({ adapter });
}

module.exports = { createDatabaseClient };
