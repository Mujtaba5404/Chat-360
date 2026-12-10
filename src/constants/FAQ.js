/** Options and defaults for an FAQ record (`/:slug/faqs`). */
const FAQ = {
  DEFAULTS: {
    question: "",
    answer: "",
    isActive: true,
  },
  STATUSES: [
    { value: "all", label: "All" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ],
  QUESTION_MAX: 200,
  ANSWER_MAX: 2000,
};

/**
 * The backend stores question and answer in lowercase, so each sentence and line is
 * shown with a capital first letter: "ships today. track it here" → "Ships today. Track it here".
 */
export const sentenceCase = (text = "") =>
  (text ?? "").replace(
    /(^|[.!?]\s+|\n\s*)(\p{Ll})/gu,
    (_, start, letter) => start + letter.toUpperCase(),
  );

/** An FAQ record → form values. */
export const toFaqValues = (faq) => ({
  question: faq?.question ?? FAQ.DEFAULTS.question,
  answer: faq?.answer ?? FAQ.DEFAULTS.answer,
  isActive: faq?.isActive ?? FAQ.DEFAULTS.isActive,
});

/** Form values → the body the FAQ API expects (every field, on create and update). */
export const toFaqPayload = (values) => ({
  question: values.question.trim(),
  answer: values.answer.trim(),
  isActive: values.isActive,
});

export default FAQ;
