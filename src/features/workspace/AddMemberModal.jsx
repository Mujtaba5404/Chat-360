import { Select } from "@mantine/core";
import { useForm } from "@mantine/form";
import { IconUser } from "@tabler/icons-react";
import { useGetAllAdminUsersQuery } from "../../api/admin";
import { useCreateMembershipMutation } from "../../api/membership";
import FormModal from "../../components/FormModal";
import RolePicker from "../../components/RolePicker";
import INVITATION from "../../constants/INVITATION";

/** Super admin only: add an existing account to this workspace with a role. */
const AddMemberModal = ({ memberIds, onClose }) => {
  const { data: users = [], isLoading } = useGetAllAdminUsersQuery();
  const createMutation = useCreateMembershipMutation();

  const form = useForm({
    initialValues: { user: null, role: INVITATION.DEFAULT_ROLE },
    validate: {
      user: (value) => (value ? null : "Choose a person"),
      role: (value) => (value ? null : "Choose a role"),
    },
  });

  const options = users
    .filter((user) => !memberIds.has(user._id))
    .map((user) => ({
      value: user._id,
      label: `${user.name} · ${user.email}`,
    }));

  const submit = form.onSubmit((values) =>
    createMutation.mutate(
      { ...values, joinedAt: new Date().toISOString() },
      { onSuccess: onClose },
    ),
  );

  return (
    <FormModal
      opened
      onClose={onClose}
      title="Add member"
      submitLabel="Add member"
      size="lg"
      loading={createMutation.isPending}
      onSubmit={submit}
    >
      <Select
        label="Person"
        description="Anyone with an account on the platform. To bring in someone new, send an invitation instead."
        placeholder={
          isLoading ? "Loading accounts…" : "Search by name or email"
        }
        withAsterisk
        searchable
        data-autofocus
        nothingFoundMessage="No one else to add"
        leftSection={<IconUser size={16} stroke={1.75} />}
        data={options}
        {...form.getInputProps("user")}
      />
      <RolePicker
        value={form.values.role}
        onChange={(value) => form.setFieldValue("role", value)}
        error={form.errors.role}
      />
    </FormModal>
  );
};

export default AddMemberModal;
