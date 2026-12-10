import type { Locale } from "../i18n/locale";
import { asLocale } from "../i18n/locale";
import { translator } from "../i18n/messages";
import { spiritualityQuestionId } from "./spirituality";

type Category = { name?: string; questions: string[] };
type Review = { categories: Category[]; scale: string[]; firstValue: number; sourceOrder: boolean; questionOrder?: string[]; locale: Locale };

/** Snapshot submitted wording, locale, scale and question order for later review. */
export function createAnswerReview(
  locale: Locale,
  categories: Category[],
  scale: string[],
  firstValue: number,
  formData: FormData,
  sourceOrder = false,
) {
  const t = translator(locale);
  const order = formData.get("questionOrder");
  const questionOrder = typeof order === "string" && order.length <= 3500 ? order.split(",") : [];
  return {
    locale,
    questionOrder,
    categories: categories.map(({ name, questions }) => ({ name: name ?? "", questions })),
    scale: scale.map((label) => t(label)),
    firstValue,
    sourceOrder,
  };
}

/** Narrow stored JSON to a non-array object before reading named fields. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validate persisted review data and supply defaults for fields absent from older attempts. */
function readReview(value: unknown, defaults: Pick<Review, "locale" | "firstValue" | "sourceOrder">): Review | undefined {
  if (!isRecord(value) || !Array.isArray(value.categories) || !Array.isArray(value.scale)) return undefined;
  if (!value.scale.every((label: unknown) => typeof label === "string")) return undefined;
  const categories: Category[] = [];
  for (const category of value.categories) {
    if (!isRecord(category) || !Array.isArray(category.questions) ||
      !category.questions.every((question: unknown) => typeof question === "string")) return undefined;
    categories.push({ name: typeof category.name === "string" ? category.name : undefined, questions: category.questions });
  }
  return {
    categories, scale: value.scale,
    firstValue: typeof value.firstValue === "number" ? value.firstValue : defaults.firstValue,
    sourceOrder: typeof value.sourceOrder === "boolean" ? value.sourceOrder : defaults.sourceOrder,
    questionOrder: Array.isArray(value.questionOrder) && value.questionOrder.every((id) => typeof id === "string")
      ? value.questionOrder : undefined,
    locale: typeof value.locale === "string" ? asLocale(value.locale) : defaults.locale,
  };
}

/** Reconstruct the submitted answer labels and order using the snapshot or historical definition. */
export function savedAnswers(
  attempt: { result: unknown; answers: unknown; version: { definition: unknown } },
  defaults: Pick<Review, "locale" | "firstValue" | "sourceOrder">,
) {
  if (!isRecord(attempt.answers)) return undefined;
  const answers = attempt.answers;
  const frozen = isRecord(attempt.result) && readReview(attempt.result.review, defaults);
  const review = frozen || readReview(attempt.version.definition, defaults);
  if (!review) return undefined;
  const rows = review.categories.flatMap((category, index) => category.questions.flatMap((question, position) => {
    const id = spiritualityQuestionId(index, position);
    if (!Object.hasOwn(answers, id)) return [];
    const value = answers[id];
    const label = value === null ? review.scale.at(-1)
      : typeof value === "number" ? review.scale[value - review.firstValue] : undefined;
    return [{ id, question, label: label ?? String(value), order: position * review.categories.length + index }];
  }));
  const positions = new Map(review.questionOrder?.map((id, index) => [id, index]));
  if (positions.size === rows.length && rows.every(({ id }) => positions.has(id))) {
    rows.sort((first, second) => positions.get(first.id)! - positions.get(second.id)!);
  } else if (review.sourceOrder) {
    rows.sort((first, second) => first.order - second.order);
  }
  return { rows, locale: review.locale };
}
