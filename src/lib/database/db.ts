import "server-only";
import type { PrismaClient } from "@prisma/client";

import { createDatabaseClient } from "./client.cjs";

const globalDatabase = globalThis as typeof globalThis & { prisma?: PrismaClient };
export const db = globalDatabase.prisma ?? createDatabaseClient();
if (process.env.NODE_ENV !== "production") globalDatabase.prisma = db;
