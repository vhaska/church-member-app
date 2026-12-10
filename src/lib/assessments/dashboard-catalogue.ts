import type { Instrument } from "@prisma/client";
import { spiritualityVersionId } from "./spirituality";
import { gifts, giftsQuestionCount, giftsVersionPrefix } from "./spiritual-gifts";
import { healthQuestionCount, healthTitle, personalHealthPath, personalHealthPrefix } from "./church-health";
import { spiritualityInstrumentPrefix, spiritualityTitle, spiritualityQuestionCount } from "./spirituality-instrument";

export const assessments = [
  { title: spiritualityTitle, description: "Explore 10 spiritual temperaments.", count: spiritualityQuestionCount, href: "/spirituality" },
  { title: gifts.title, description: "Reflect on 16 spiritual gift categories.", count: giftsQuestionCount, href: "/spiritual-gifts" },
  { title: healthTitle, description: "Reflect on your experience of life in your congregation.", count: healthQuestionCount, href: personalHealthPath },
];

// Older versions keep their result links. Unknown formats still appear in history.
/** Select the result route and display label appropriate to the saved instrument version. */
export function historyPresentation(instrument: Instrument, versionId: string) {
  const title = instrument === "SPIRITUALITY" ? spiritualityTitle
    : instrument === "GIFTS" ? gifts.title : healthTitle;

  if (versionId === spiritualityVersionId || versionId.startsWith(spiritualityInstrumentPrefix)) {
    return { title, route: "/spirituality" };
  }
  if (versionId.startsWith(giftsVersionPrefix)) return { title, route: "/spiritual-gifts" };
  if (versionId.startsWith(personalHealthPrefix)) return { title, route: personalHealthPath };
  return { title, route: null };
}
