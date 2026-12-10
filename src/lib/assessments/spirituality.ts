export const spiritualityVersionId = "spirituality-reflection-v1";

/** Keep response IDs stable across locales by deriving them from category and question positions. */
export function spiritualityQuestionId(category: number, question: number) {
  return `question-${category + 1}-${question + 1}`;
}
