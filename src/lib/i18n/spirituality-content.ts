// Generated from content/languages.json. Run npm run translations:sync after adding a language.
import { createContentCatalogue } from "./content-catalogue";
import english from "../../../content/en/spirituality.json";
import reference from "../../../content/reference/spirituality.json";
import locale0 from "../../../content/cs/spirituality.json";
import locale1 from "../../../content/es/spirituality.json";
import locale2 from "../../../content/pt/spirituality.json";
import locale3 from "../../../content/de/spirituality.json";
import locale4 from "../../../content/nb/spirituality.json";

export const spiritualityContent = createContentCatalogue(english, reference, { "cs": locale0, "es": locale1, "pt": locale2, "de": locale3, "nb": locale4 });
