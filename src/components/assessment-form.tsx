import { getTranslator } from "../lib/i18n/request-locale";
import { randomInt } from "node:crypto";
import { spiritualityQuestionId } from "../lib/assessments/spirituality";

/** Render a shared questionnaire with each instrument's scale and display order. */
export async function AssessmentForm({ categories, scale, firstValue = 1, sourceOrder = false, showValues = false, buttonLabel = "Submit and view results", action }: {
  categories: { questions: string[] }[];
  scale: string[];
  firstValue?: number;
  sourceOrder?: boolean;
  showValues?: boolean;
  buttonLabel?: string;
  action: (formData: FormData) => Promise<void>;
}) {
  const t = await getTranslator();
  const questions = categories.flatMap((category, categoryIndex) =>
    category.questions.map((text, questionIndex) => ({
      id: spiritualityQuestionId(categoryIndex, questionIndex),
      text,
      order: questionIndex * categories.length + categoryIndex,
    })),
  );
  if (sourceOrder) {
    questions.sort((first, second) => first.order - second.order);
  } else {
    for (let index = questions.length - 1; index > 0; index--) {
      const swapIndex = randomInt(index + 1);
      [questions[index], questions[swapIndex]] = [questions[swapIndex], questions[index]];
    }
  }

  return <form action={action} className="stack">
    <input type="hidden" name="questionOrder" value={questions.map(({ id }) => id).join(",")} />
    <ol className="panel assessment-questions">
      {questions.map(({ id, text }) => <li key={id}>
        <fieldset className="assessment-rating">
          <legend>{text}</legend>
          <div className="assessment-options">
            {scale.map((label, index) => <label key={label}>
              <input type="radio" name={id} value={index + firstValue} required />
              <span>{showValues && `${index + firstValue} · `}{t(label)}</span>
            </label>)}
          </div>
        </fieldset>
      </li>)}
    </ol>
    <div><button>{t(buttonLabel)}</button></div>
  </form>
}
