import type { Question as FormAssignmentQuestion } from "./model";
export type FormAssignmentAnswers = Record<string, string>;

type ConditionalFormQuestion = Pick<
  FormAssignmentQuestion,
  "id" | "questionText"
> & {
  options?: { value: number | string; label: string }[];
};

const EMOTIONS_MAIN_QUESTION = "Como você está se sentindo hoje?";
const EMOTIONS_FINAL_QUESTION = "O que está afetando mais você?";

const EMOTIONS_CONDITIONAL_QUESTIONS = [
  "Muito Agradável ou Agradável: O que descreve melhor esse sentimento?",
  "Levemente Desagradável ou Muito Desagradável: O que descreve melhor esse sentimento?",
  "Neutro: O que descreve melhor esse sentimento?",
] as const;

const EMOTIONS_VISIBILITY_RULES = [
  {
    contains: "Muito Agradável",
    target: EMOTIONS_CONDITIONAL_QUESTIONS[0],
  },
  {
    contains: "Agradável",
    target: EMOTIONS_CONDITIONAL_QUESTIONS[0],
  },
  {
    contains: "Muito Desagradável",
    target: EMOTIONS_CONDITIONAL_QUESTIONS[1],
  },
  {
    contains: "Levemente Desagradável",
    target: EMOTIONS_CONDITIONAL_QUESTIONS[1],
  },
  {
    contains: "Neutro",
    target: EMOTIONS_CONDITIONAL_QUESTIONS[2],
  },
] as const;

function getSelectedEmotionsBranch(
  questions: ConditionalFormQuestion[],
  answers: FormAssignmentAnswers,
): string | null {
  const mainQuestion = questions.find(
    (question) => question.questionText.trim() === EMOTIONS_MAIN_QUESTION,
  );
  const selectedValue = mainQuestion ? answers[mainQuestion.id] : null;
  const selectedOption = mainQuestion?.options?.find(
    (option) => String(option.value) === selectedValue,
  );

  if (!selectedOption) return null;
  return (
    EMOTIONS_VISIBILITY_RULES.find((rule) =>
      selectedOption.label.includes(rule.contains),
    )?.target ?? null
  );
}

export function getVisibleFormAssignmentQuestions<
  T extends ConditionalFormQuestion,
>(questions: T[], answers: FormAssignmentAnswers): T[] {
  const selectedBranch = getSelectedEmotionsBranch(questions, answers);
  const selectedBranchQuestion = selectedBranch
    ? questions.find(
        (question) => question.questionText.trim() === selectedBranch,
      )
    : null;
  const branchIsAnswered = Boolean(
    selectedBranchQuestion && answers[selectedBranchQuestion.id]?.trim(),
  );

  return questions.filter((question) => {
    const questionText = question.questionText.trim();
    if (questionText === EMOTIONS_MAIN_QUESTION) return true;
    if (questionText === EMOTIONS_FINAL_QUESTION) return branchIsAnswered;
    if (
      EMOTIONS_CONDITIONAL_QUESTIONS.includes(
        questionText as (typeof EMOTIONS_CONDITIONAL_QUESTIONS)[number],
      )
    ) {
      return questionText === selectedBranch;
    }
    return true;
  });
}

export function prepareVisibleFormAssignmentAnswers(
  questions: ConditionalFormQuestion[],
  answers: FormAssignmentAnswers,
): FormAssignmentAnswers {
  const visibleQuestionIds = new Set(
    getVisibleFormAssignmentQuestions(questions, answers).map(
      (question) => question.id,
    ),
  );

  return Object.fromEntries(
    Object.entries(answers).filter(([key]) => {
      const questionId = key.endsWith("_comment")
        ? key.slice(0, -"_comment".length)
        : key;
      return visibleQuestionIds.has(questionId);
    }),
  );
}

export function updateFormAnswer(
  questions: Pick<ConditionalFormQuestion, "id" | "questionText">[],
  answers: FormAssignmentAnswers,
  questionId: string,
  value: string,
): FormAssignmentAnswers {
  const nextAnswers = { ...answers, [questionId]: value };
  if (answers[questionId] === value) return nextAnswers;

  const questionText = questions
    .find((question) => question.id === questionId)
    ?.questionText.trim();
  const mainChanged = questionText === EMOTIONS_MAIN_QUESTION;
  const branchChanged = EMOTIONS_CONDITIONAL_QUESTIONS.some(
    (text) => text === questionText,
  );
  if (!mainChanged && !branchChanged) return nextAnswers;

  for (const question of questions) {
    const text = question.questionText.trim();
    if (
      text === EMOTIONS_FINAL_QUESTION ||
      (mainChanged &&
        EMOTIONS_CONDITIONAL_QUESTIONS.some((branch) => branch === text))
    ) {
      delete nextAnswers[question.id];
      delete nextAnswers[`${question.id}_comment`];
    }
  }
  return nextAnswers;
}

export function getMissingRequiredQuestionIds(
  visibleQuestions: FormAssignmentQuestion[],
  answers: FormAssignmentAnswers,
): string[] {
  return visibleQuestions
    .filter((question) => question.required && !answers[question.id]?.trim())
    .map((question) => question.id);
}

export function updateMultipleChoiceAnswer(
  currentAnswer: string | undefined,
  optionValue: string,
  checked: boolean,
): string {
  const selectedValues = (currentAnswer ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const nextValues = checked
    ? [...new Set([...selectedValues, optionValue])]
    : selectedValues.filter((value) => value !== optionValue);
  return nextValues.join(",");
}
