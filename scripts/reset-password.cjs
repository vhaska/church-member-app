const { createDatabaseClient } = require("../src/lib/database/client.cjs");
const { createHash, randomBytes, scrypt } = require("node:crypto");
const { createInterface } = require("node:readline/promises");
const { Writable } = require("node:stream");
const { promisify } = require("node:util");

const derive = promisify(scrypt);

/** Recover an account from the terminal and revoke sessions after the password changes. */
async function main() {
  const { stdin, stdout } = process;
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error("Run this command in an interactive terminal.");
  }

  // Suppress readline's terminal output so it never echoes either password.
  const hiddenOutput = new Writable({
    write(_chunk, _encoding, done) { done(); },
  });
  const prompt = createInterface({ input: stdin, output: hiddenOutput, terminal: true, historySize: 0 });
  const interrupted = new AbortController();
  prompt.on("SIGINT", () => interrupted.abort());

  let email;
  let password;
  try {
    async function ask(label) {
      stdout.write(label);
      const answer = await prompt.question("", { signal: interrupted.signal });
      stdout.write("\n");
      return answer;
    }

    email = (await ask("Registered email: ")).trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid registered email address.");
    }

    password = await ask("New password (hidden): ");
    if (password.length < 12 || password.length > 128) {
      throw new Error("Use a password of 12 to 128 characters.");
    }
    if (password !== await ask("Confirm new password (hidden): ")) {
      throw new Error("The two passwords did not match.");
    }
  } finally {
    prompt.close();
  }

  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt, 64);
  const key = createHash("sha256").update(email).digest("hex");
  const db = createDatabaseClient();
  try {
    await db.$transaction(async (tx) => {
      const member = await tx.member.update({
        where: { email },
        data: { passwordHash: salt + "." + hash.toString("hex") },
        select: { id: true },
      });
      await tx.passwordReset.deleteMany({ where: { memberId: member.id } });
      await tx.session.deleteMany({ where: { memberId: member.id } });
      await tx.loginThrottle.deleteMany({ where: { key } });
    });
    console.log("Password updated. Sign in with your new password.");
  } catch (error) {
    if (error.code === "P2025") {
      throw new Error("No account was found for that email in this database.");
    }
    throw new Error("Could not reset the password. Check the portal database connection.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error.name === "AbortError" ? "\nPassword reset cancelled." : error.message);
  process.exitCode = 1;
});
