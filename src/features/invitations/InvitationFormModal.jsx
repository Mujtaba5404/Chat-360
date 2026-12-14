import { Select, TagsInput, Text, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { IconClockHour4, IconMail } from "@tabler/icons-react";
import dayjs from "dayjs";
import {
  useCreateInvitationMutation,
  useUpdateInvitationMutation,
} from "../../api/invitation";
import FormModal from "../../components/FormModal";
import INVITATION, {
  INVITATION_STATUS,
  expiryFromNow,
  invitationStatus,
} from "../../constants/INVITATION";
import RolePicker from "../../components/RolePicker";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalize = (email) => email.trim().toLowerCase();

/** Emails that already have an invitation waiting for an answer (other than `invitation`). */
const pendingEmails = (invitations, invitation) =>
  new Set(
    invitations
      .filter(
        (item) =>
          item._id !== invitation?._id &&
          invitationStatus(item) === INVITATION_STATUS.PENDING,
      )
      .map((item) => normalize(item.email)),
  );

const KEEP_EXPIRY = "keep";

const dateLabel = (date) => dayjs(date).format("ddd, MMM D");

/** "Link expires" choices: keep the current date, or move it to N days from now. */
const expiryOptions = (expiresAt) => [
  {
    value: KEEP_EXPIRY,
    label: `${dateLabel(expiresAt)} (current)`,
  },
  ...INVITATION.EXPIRY_DAYS.map((days) => ({
    value: String(days),
    label: `In ${days} ${days === 1 ? "day" : "days"} · ${dateLabel(expiryFromNow(days))}`,
  })),
];

/**
 * New: invite one or more emails to a role. Edit: change a pending invitation's email,
 * role or expiry date.
 */
const InvitationFormModal = ({ invitation, invitations, onClose }) => {
  const isEdit = Boolean(invitation);
  const createMutation = useCreateInvitationMutation();
  const updateMutation = useUpdateInvitationMutation();
  const taken = pendingEmails(invitations, invitation);

  const form = useForm({
    initialValues: {
      emails: [],
      email: invitation?.email ?? "",
      role: invitation?.role ?? INVITATION.DEFAULT_ROLE,
      expiry: KEEP_EXPIRY,
    },
    validate: {
      emails: (value) => {
        if (isEdit) return null;
        if (!value.length) return "Add at least one email";
        const invalid = value.filter((email) => !EMAIL_PATTERN.test(email));
        if (invalid.length) return `Not a valid email: ${invalid.join(", ")}`;
        const pending = value.filter((email) => taken.has(email));
        if (pending.length) return `Already invited: ${pending.join(", ")}`;
        return null;
      },
      email: (value) => {
        if (!isEdit) return null;
        if (!EMAIL_PATTERN.test(value.trim())) return "Enter a valid email";
        return taken.has(normalize(value))
          ? "This email already has a pending invitation"
          : null;
      },
      role: (value) => (value ? null : "Choose a role"),
    },
  });
  const { emails } = form.values;

  const submit = form.onSubmit((values) => {
    if (isEdit) {
      updateMutation.mutate(
        {
          id: invitation._id,
          email: normalize(values.email),
          role: values.role,
          metadata: invitation.metadata ?? {},
          ...(values.expiry !== KEEP_EXPIRY && {
            expiresAt: expiryFromNow(Number(values.expiry)),
          }),
        },
        { onSuccess: onClose },
      );
      return;
    }

    createMutation.mutate(
      { emails: values.emails, role: values.role, metadata: {} },
      {
        onSuccess: ({ failed }) => {
          if (!failed.length) return onClose();
          // Keep only the emails that didn't go through, with the reason.
          form.setFieldValue(
            "emails",
            failed.map((item) => item.email),
          );
          form.setFieldError(
            "emails",
            failed.map((item) => `${item.email}: ${item.message}`).join(" · "),
          );
        },
      },
    );
  });

  return (
    <FormModal
      opened
      onClose={onClose}
      title={isEdit ? "Edit invitation" : "Invite people"}
      submitLabel={
        isEdit
          ? "Save changes"
          : emails.length > 1
            ? `Send ${emails.length} invitations`
            : "Send invitation"
      }
      size="lg"
      loading={createMutation.isPending || updateMutation.isPending}
      onSubmit={submit}
    >
      {isEdit ? (
        <TextInput
          label="Email"
          withAsterisk
          type="email"
          data-autofocus
          leftSection={<IconMail size={16} stroke={1.75} />}
          {...form.getInputProps("email")}
        />
      ) : (
        <TagsInput
          label="Emails"
          description="Press Enter or comma after each email, or paste a list."
          placeholder={emails.length ? "" : "name@company.com"}
          withAsterisk
          data-autofocus
          clearable
          leftSection={<IconMail size={16} stroke={1.75} />}
          splitChars={[",", " ", ";"]}
          maxTags={INVITATION.MAX_EMAILS}
          {...form.getInputProps("emails")}
          onChange={(value) =>
            form.setFieldValue("emails", [...new Set(value.map(normalize))])
          }
        />
      )}

      <RolePicker
        value={form.values.role}
        onChange={(value) => form.setFieldValue("role", value)}
        error={form.errors.role}
      />

      {isEdit ? (
        <Select
          label="Link expires"
          description="Give them more time to accept, or close the window sooner."
          leftSection={<IconClockHour4 size={16} stroke={1.75} />}
          data={expiryOptions(invitation.expiresAt)}
          allowDeselect={false}
          comboboxProps={{ withinPortal: true }}
          {...form.getInputProps("expiry")}
        />
      ) : (
        <Text size="xs" c="dimmed">
          Each person gets an email with a link to join. Links expire after{" "}
          {INVITATION.VALIDITY_DAYS} days.
        </Text>
      )}
    </FormModal>
  );
};

export default InvitationFormModal;
