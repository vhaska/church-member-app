export const spiritualityVersionId = "spirituality-reflection-v1";

export function spiritualityQuestionId(category: number, question: number) {
  return `question-${category + 1}-${question + 1}`;
}
