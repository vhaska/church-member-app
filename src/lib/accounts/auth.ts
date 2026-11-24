import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "../database/db";

const derive = promisify(scrypt);
const sessionCookie = "church_session";
const sessionDuration = 60 * 60 * 24 * 7;
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");
export const validToken = (value: string) => /^[\w-]{43}$/.test(value);
export const validEmail = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt, 64) as Buffer;
  return salt + "." + hash.toString("hex");
}

export async function verifyPassword(password: string, stored?: string) {
  const [salt, hash] = (stored ?? "0".repeat(32) + "." + "0".repeat(128)).split(".");
  const actual = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(actual, Buffer.from(hash, "hex")) && Boolean(stored);
}

export async function createSession(memberId: string, expectedPasswordHash?: string) {
  const token = newToken();
  const jar = await cookies();
  const previous = jar.get(sessionCookie)?.value;
  const created = await db.$transaction(async (tx) => {
    if (expectedPasswordHash !== undefined) {
      const [member] = await tx.$queryRaw<{ passwordHash: string }[]>`
        SELECT "passwordHash" FROM "Member" WHERE "id" = ${memberId} FOR UPDATE
      `;
      if (member?.passwordHash !== expectedPasswordHash) return false;
    }
    if (previous && validToken(previous)) {
      await tx.session.deleteMany({ where: { digest: digest(previous) } });
    }
    await tx.session.create({
      data: { digest: digest(token), memberId, expiresAt: new Date(Date.now() + sessionDuration * 1000) },
    });
    return true;
  });
  if (!created) return false;
  jar.set(sessionCookie, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: sessionDuration,
  });
  return true;
}

export async function clearSession() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token && validToken(token)) await db.session.deleteMany({ where: { digest: digest(token) } });
  jar.delete(sessionCookie);
}

export async function currentMember() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !validToken(token)) return null;
  const session = await db.session.findUnique({
    where: { digest: digest(token), expiresAt: { gt: new Date() } },
    select: { member: { select: { id: true, name: true, churchId: true, role: true, church: { select: { name: true } } } } },
  });
  return session?.member ?? null;
}

export async function requireMember() {
  const member = await currentMember();
  if (!member) redirect("/sign-in");
  return member;
}
