// Generated from content/languages.json. Run npm run translations:sync after adding a language.
import { createContentCatalogue } from "./content-catalogue";
import english from "../../../content/en/interface.json";
import reference from "../../../content/reference/interface.json";
import locale0 from "../../../content/cs/interface.json";
import locale1 from "../../../content/es/interface.json";
import locale2 from "../../../content/pt/interface.json";
import locale3 from "../../../content/de/interface.json";
import locale4 from "../../../content/nb/interface.json";

export const interfaceContent = createContentCatalogue(english, reference, { "cs": locale0, "es": locale1, "pt": locale2, "de": locale3, "nb": locale4 });
