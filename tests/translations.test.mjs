import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const tool = fileURLToPath(new URL("../scripts/translations.cjs", import.meta.url));

test("an English edit requires review in each language independently", () => {
  const fixture = mkdtempSync(join(tmpdir(), "portal-translations-"));
  try {
    mkdirSync(join(fixture, "scripts"));
    const command = join(fixture, "scripts/translations.cjs");
    copyFileSync(tool, command);
    const key = "health.welcome.item.1";
    const write = (file, value) => writeFileSync(join(fixture, "content", file), JSON.stringify(value));
    for (const locale of ["en", "reference", "de", "nb"]) {
      mkdirSync(join(fixture, "content", locale), { recursive: true });
      write(`${locale}/church-health.json`, { [key]: locale === "en" ? "New wording" : "Old wording" });
    }
    write("translation-approvals.json", {});
    write("languages.json", { en: "English", de: "Deutsch", nb: "Norsk bokmål" });

    const stale = spawnSync(process.execPath, [command, "check"], { encoding: "utf8" });
    assert.equal(stale.status, 1);
    assert.match(stale.stdout, /2 entries need translation review/);

    write("de/church-health.json", { [key]: "Neuer Wortlaut" });
    execFileSync(process.execPath, [command, "approve", "de", "church-health", key]);
    assert.match(execFileSync(process.execPath, [command, "check", "de"], { encoding: "utf8" }), /up to date/);

    const pending = spawnSync(process.execPath, [command, "check", "nb"], { encoding: "utf8" });
    assert.equal(pending.status, 1);
    assert.match(pending.stdout, /New wording/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
