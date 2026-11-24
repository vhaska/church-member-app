import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import test from "node:test";
import { PrismaClient } from "@prisma/client";

const base = process.env.TEST_PORTAL_URL;
const databaseUrl = process.env.TEST_DATABASE_URL;

async function request(path, cookie, fields) {
  const headers = cookie ? { cookie } : {};
  const url = new URL(path, base);
  const page = await fetch(url, { headers, redirect: "manual" });
  if (!fields) return page;
  const body = new FormData();
  const html = await page.text();
  const forms = Array.from(html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/g), ([form]) => form);
  const form = forms.find((candidate) => !candidate.includes('name="language"') &&
    Object.keys(fields).every((name) => candidate.includes(`name="${name}"`)));
  assert.ok(form, "Expected a form matching the submitted fields");
  for (const [, name, value] of form.matchAll(/<input[^>]*name="(\$ACTION_[^"]+)"(?: value="([^"]*)")?[^>]*>/g)) {
    body.append(name, (value ?? "").replaceAll("&quot;", '"').replaceAll("&amp;", "&"));
  }
  assert.ok(body.keys().next().value, "Expected a server action form");
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return fetch(url, { method: "POST", headers: { ...headers, origin: url.origin }, body, redirect: "manual" });
}

function session(response) {
  assert.equal(response.headers.get("location"), "/dashboard");
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie ?? "", /HttpOnly/i);
  return cookie.split(";")[0];
}

test("registration, single-use invitations, role restrictions and sign-out", { skip: !databaseUrl }, async () => {
  assert.ok(base, "Set TEST_PORTAL_URL to the app connected to TEST_DATABASE_URL");
  assert.match(new URL(databaseUrl).pathname, /_test$/, "Use a dedicated database ending in _test");
  const db = new PrismaClient({ datasourceUrl: databaseUrl });
  const suffix = randomBytes(8).toString("hex");
  const adminEmail = `admin-${suffix}@example.org`;
  const memberEmail = `member-${suffix}@example.org`;
  const password = randomBytes(24).toString("base64url");
  const code = randomBytes(32).toString("base64url");
  let church;
  try {
    church = await db.church.create({ data: {
      name: "Integration Test Church",
      invitations: { create: {
        email: adminEmail, role: "ADMIN", expiresAt: new Date(Date.now() + 60_000),
        digest: createHash("sha256").update(code).digest("hex"),
      } },
    } });
    assert.equal((await request("/dashboard")).headers.get("location"), "/sign-in");
    const admin = session(await request("/register", null, { name: "Test Admin", email: adminEmail, password, code }));
    const invite = await request("/administration", admin, { email: memberEmail, role: "MEMBER" });
    const invitedCode = (await invite.text()).match(/readonly=""[^>]*value="([\w-]{43})"/i)?.[1];
    assert.ok(invitedCode, "Expected an invitation code");
    const registration = { name: "Test Member", email: memberEmail, password, code: invitedCode };
    const member = session(await request("/register", null, registration));
    assert.match(await (await request("/register", null, registration)).text(), /invalid or has expired/);
    assert.equal((await request("/administration", member)).status, 404);
    assert.equal((await request("/church-health", member)).status, 404);
    assert.equal((await request("/church-health", admin)).status, 200);
    const signedIn = session(await request("/sign-in", null, { email: memberEmail, password }));
    const answers = Object.fromEntries(Array.from({ length: 70 }, (_, index) => [
      `question-${Math.floor(index / 7) + 1}-${index % 7 + 1}`, "3",
    ]));
    const submitted = await request("/spirituality", signedIn, answers);
    const resultPath = submitted.headers.get("location");
    assert.match(resultPath ?? "", /^\/spirituality\?result=/);
    const result = await request(resultPath, signedIn);
    assert.equal(result.status, 200);
    assert.match((await result.text()).replaceAll("<!-- -->", ""), /21 \/ 21/);
    assert.equal((await request(resultPath, admin)).status, 404);
    assert.ok((await (await request("/dashboard", signedIn)).text()).includes(resultPath));
    assert.equal((await request("/dashboard", signedIn, {})).headers.get("location"), "/sign-in");
    assert.equal((await request("/dashboard", signedIn)).headers.get("location"), "/sign-in");
  } finally {
    if (church) {
      await db.member.deleteMany({ where: { churchId: church.id } });
      await db.church.delete({ where: { id: church.id } });
      await db.loginThrottle.deleteMany({ where: { key: createHash("sha256").update(memberEmail).digest("hex") } });
    }
    await db.$disconnect();
  }
});

test("sign-in handles an unavailable PostgreSQL server", { skip: !process.env.TEST_DATABASE_OFFLINE }, async () => {
  const response = await request("/sign-in", null, { email: "offline@example.org", password: "test-password" });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /can’t reach its database right now/);
});
