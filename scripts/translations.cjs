const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "../content");
const approvalsFile = path.join(root, "translation-approvals.json");
const files = fs.readdirSync(path.join(root, "en")).filter((file) => file.endsWith(".json"));

/** Load a JSON catalogue for the translation maintenance commands. */
function read(file) {
  const content = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    throw new Error(`Expected a JSON object in ${file}`);
  }
  return content;
}

/** Compare the variables expected by a translation independently of their order. */
const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g))].sort().join(",");
/** Treat blank catalogue strings as missing translations. */
const valid = (text) => typeof text === "string" && Boolean(text.trim());

/** Check source approval and placeholder compatibility before using translated text. */
function validateTranslation(locale, file, english, source, translation) {
  for (const [key, text] of Object.entries(english)) {
    if (!valid(text)) throw new Error(`en/${file}: ${key} needs non-empty text.`);
    if (source[key] && placeholders(text) !== placeholders(source[key])) {
      throw new Error(`en/${file}: keep the placeholders in ${key} unchanged.`);
    }
    if (valid(translation[key]) && placeholders(text) !== placeholders(translation[key])) {
      throw new Error(`${locale}/${file}: check the placeholders in ${key}.`);
    }
  }
  for (const key of Object.keys(source)) {
    if (!Object.hasOwn(english, key)) throw new Error(`en/${file}: the stable key ${key} is missing.`);
  }
  for (const key of Object.keys(translation)) {
    if (!Object.hasOwn(english, key)) throw new Error(`${locale}/${file}: unknown key ${key}.`);
  }
}

const modules = {
  interface: "interfaceContent",
  spirituality: "spiritualityContent",
  gifts: "giftsContent",
  "church-health": "churchHealthContent",
};

/** Generate locale bindings and synchronize translation files with the English catalogue. */
function syncCatalogues(locales) {
  for (const locale of locales) {
    const folder = path.join(root, locale);
    fs.mkdirSync(folder, { recursive: true });
    for (const file of files) {
      const target = path.join(folder, file);
      if (!fs.existsSync(target)) fs.writeFileSync(target, "{}\n", { flag: "wx" });
    }
  }
  for (const [group, exportName] of Object.entries(modules)) {
    const moduleName = path.join(root, "../src/lib/i18n", `${group}-content.ts`);
    const imports = locales.map((locale, index) => `import locale${index} from "../../../content/${locale}/${group}.json";`);
    const properties = locales.map((locale, index) => `${JSON.stringify(locale)}: locale${index}`);
    const code = [
      "// Generated from content/languages.json. Run npm run translations:sync after adding a language.",
      'import { createContentCatalogue } from "./content-catalogue";',
      `import english from "../../../content/en/${group}.json";`,
      `import reference from "../../../content/reference/${group}.json";`,
      ...imports,
      "",
      `export const ${exportName} = createContentCatalogue(english, reference, { ${properties.join(", ")} });`,
      "",
    ].join("\n");
    if (!fs.existsSync(moduleName) || fs.readFileSync(moduleName, "utf8") !== code) fs.writeFileSync(moduleName, code);
  }
  console.log(`Prepared catalogues for ${locales.length + 1} languages.`);
}

/** Dispatch translation checks, approvals and catalogue synchronization from the command line. */
function main() {
  const [mode = "check", locale, group, ...keys] = process.argv.slice(2);
  const languages = read(path.join(root, "languages.json"));
  if (!valid(languages.en) || Object.entries(languages).some(([code, label]) =>
    !/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(code) || !valid(label))) {
    throw new Error("Use language tags and non-empty language names in content/languages.json. Keep en as the base language.");
  }
  const locales = Object.keys(languages).filter((code) => code !== "en");
  if (mode === "sync") {
    syncCatalogues(locales);
    return;
  }
  const approvals = read(approvalsFile);
  const selected = group ? [`${group}.json`] : files;
  if (!selected.every((file) => files.includes(file)) ||
    (locale && !locales.includes(locale)) ||
    (mode !== "check" && (mode !== "approve" || !locale || !group))) {
    throw new Error("Use check [language] [file], or approve <language> <file> [text-key …].");
  }

  let total = 0;
  for (const language of locale ? [locale] : locales) {
    for (const file of selected) {
      const english = read(path.join(root, "en", file));
      const source = read(path.join(root, "reference", file));
      const translation = read(path.join(root, language, file));
      validateTranslation(language, file, english, source, translation);
      if (mode === "approve") {
        approvals[language] ??= {};
        for (const key of keys.length ? keys : Object.keys(english)) {
          if (!Object.hasOwn(english, key) || !valid(translation[key])) {
            throw new Error(`${language}/${file}: add a translation for ${key} first.`);
          }
          if (english[key] === source[key]) delete approvals[language][key];
          else approvals[language][key] = english[key];
          total++;
        }
        continue;
      }

      for (const [key, englishText] of Object.entries(english)) {
        if (valid(translation[key]) && (approvals[language]?.[key] ?? source[key]) === englishText) continue;
        console.log(`${language}/${file} · ${key}\n  English: ${englishText}\n  Translation: ${translation[key] ?? "(missing)"}`);
        total++;
      }
    }
  }
  if (mode === "approve") {
    fs.writeFileSync(approvalsFile, JSON.stringify(approvals, null, 2) + "\n");
    console.log(`Reviewed ${total} text entries for ${locale}.`);
  } else {
    console.log(total ? `${total} entries need translation review.` : "All translations are up to date.");
    if (total) process.exitCode = 1;
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
