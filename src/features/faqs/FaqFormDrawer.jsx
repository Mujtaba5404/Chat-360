import { Switch, Text, Textarea } from "@mantine/core";
import { useForm } from "@mantine/form";
import { IconChevronDown } from "@tabler/icons-react";
import { useCreateFaqMutation, useUpdateFaqMutation } from "../../api/faq";
import FormDrawer from "../../components/FormDrawer";
import FAQ, {
  sentenceCase,
  toFaqPayload,
  toFaqValues,
} from "../../constants/FAQ";
import classes from "./FaqFormDrawer.module.css";

/** Case-insensitive duplicate check against the workspace's other FAQs. */
const isTaken = (question, faqs, faq) =>
  faqs.some(
    (item) =>
      item._id !== faq?._id &&
      item.question.trim().toLowerCase() === question.trim().toLowerCase(),
  );

const counter = (value, max) => (
  <Text span inherit c={value.length > max * 0.9 ? "orange" : undefined}>
    {value.length}/{max}
  </Text>
);

const FaqFormDrawer = ({ faq, faqs, onClose }) => {
  const isEdit = Boolean(faq);
  const createMutation = useCreateFaqMutation();
  const updateMutation = useUpdateFaqMutation();
  const form = useForm({
    initialValues: toFaqValues(faq),
    validate: {
      question: (value) => {
        if (!value.trim()) return "Question is required";
        return isTaken(value, faqs, faq)
          ? "This question is already in your FAQs"
          : null;
      },
      answer: (value) => (value.trim() ? null : "Answer is required"),
    },
  });
  const { question, answer } = form.values;

  const submit = form.onSubmit((values) => {
    const payload = toFaqPayload(values);
    const options = { onSuccess: onClose };

    if (isEdit) updateMutation.mutate({ id: faq._id, ...payload }, options);
    else createMutation.mutate(payload, options);
  });

  return (
    <FormDrawer
      opened
      onClose={onClose}
      title={isEdit ? "Edit FAQ" : "New FAQ"}
      submitLabel={isEdit ? "Save changes" : "Create FAQ"}
      loading={createMutation.isPending || updateMutation.isPending}
      onSubmit={submit}
    >
      <Textarea
        label="Question"
        placeholder="How do I reset my password?"
        description="Write it the way a visitor would ask it."
        withAsterisk
        data-autofocus
        autosize
        minRows={1}
        maxRows={3}
        maxLength={FAQ.QUESTION_MAX}
        {...form.getInputProps("question")}
      />
      <Textarea
        label="Answer"
        placeholder="Go to Settings → Security and choose Reset password. We'll email you a link."
        withAsterisk
        autosize
        minRows={5}
        maxRows={12}
        maxLength={FAQ.ANSWER_MAX}
        description={counter(answer, FAQ.ANSWER_MAX)}
        inputWrapperOrder={["label", "input", "description", "error"]}
        styles={{ description: { marginTop: 4, textAlign: "right" } }}
        {...form.getInputProps("answer")}
      />
      <Switch
        label="Active"
        description="Only active FAQs are shown to visitors."
        {...form.getInputProps("isActive", { type: "checkbox" })}
      />

      <div>
        <Text size="sm" fw={500} mb={6}>
          Preview
        </Text>
        <div className={classes.preview}>
          <div className={classes.previewQuestion}>
            <Text size="sm" fw={600} className={classes.previewText}>
              {sentenceCase(question.trim()) || "Your question"}
            </Text>
            <IconChevronDown size={16} className={classes.previewIcon} />
          </div>
          <Text size="sm" c="dimmed" className={classes.previewAnswer}>
            {sentenceCase(answer.trim()) || "The answer appears here."}
          </Text>
        </div>
      </div>
    </FormDrawer>
  );
};

export default FaqFormDrawer;
