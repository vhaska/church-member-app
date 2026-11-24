// Generated from content/languages.json. Run npm run translations:sync after adding a language.
import { createContentCatalogue } from "./content-catalogue";
import english from "../../../content/en/church-health.json";
import reference from "../../../content/reference/church-health.json";
import locale0 from "../../../content/cs/church-health.json";
import locale1 from "../../../content/es/church-health.json";
import locale2 from "../../../content/pt/church-health.json";
import locale3 from "../../../content/de/church-health.json";
import locale4 from "../../../content/nb/church-health.json";

export const churchHealthContent = createContentCatalogue(english, reference, { "cs": locale0, "es": locale1, "pt": locale2, "de": locale3, "nb": locale4 });
