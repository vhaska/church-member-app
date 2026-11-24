// Generated from content/languages.json. Run npm run translations:sync after adding a language.
import { createContentCatalogue } from "./content-catalogue";
import english from "../../../content/en/gifts.json";
import reference from "../../../content/reference/gifts.json";
import locale0 from "../../../content/cs/gifts.json";
import locale1 from "../../../content/es/gifts.json";
import locale2 from "../../../content/pt/gifts.json";
import locale3 from "../../../content/de/gifts.json";
import locale4 from "../../../content/nb/gifts.json";

export const giftsContent = createContentCatalogue(english, reference, { "cs": locale0, "es": locale1, "pt": locale2, "de": locale3, "nb": locale4 });
