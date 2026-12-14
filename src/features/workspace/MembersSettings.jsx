import {
  Badge,
  Button,
  Group,
  Highlight,
  Loader,
  Select,
  Text,
} from "@mantine/core";
import { useClipboard, useLocalStorage } from "@mantine/hooks";
import {
  IconCopy,
  IconMailPlus,
  IconUserMinus,
  IconUserPlus,
} from "@tabler/icons-react";
import { useState } from "react";
import { useParams } from "react-router";
import {
  useDeleteMembershipMutation,
  useGetAllMembershipsQuery,
  useUpdateMembershipMutation,
} from "../../api/membership";
import ConfirmDialog from "../../components/ConfirmDialog";
import RowActions from "../../components/RowActions";
import SearchInput from "../../components/SearchInput";
import SettingsSection from "../../components/SettingsSection";
import UserAvatar from "../../components/UserAvatar";
import WorkspaceLink from "../../components/WorkspaceLink";
import { WORKSPACE_ROLES } from "../../constants/PLATFORM_ROLES";
import { ASSIGNABLE_ROLES, roleLabel } from "../../constants/ROLES";
import { showNotification } from "../../notifications/showNotification";
import pluralize from "../../utils/pluralize";
import AddMemberModal from "./AddMemberModal";
import { hasWorkspacePermission, isSuperAdmin } from "./userWorkspaces";
import classes from "./WorkspaceSettings.module.css";

const NO_MEMBERS = [];
const joinedLabel = (date) =>
  `Joined ${new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`;

const MembersSettings = () => {
  const { workspaceId } = useParams();
  const [auth] = useLocalStorage({
    key: "auth",
    getInitialValueInEffect: false,
  });
  const { data = NO_MEMBERS, isLoading } = useGetAllMembershipsQuery();
  const updateMutation = useUpdateMembershipMutation();
  const deleteMutation = useDeleteMembershipMutation();
  const clipboard = useClipboard();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);

  const can = (action) =>
    hasWorkspacePermission(auth, workspaceId, `Membership:${action}`);
  const canInvite = hasWorkspacePermission(
    auth,
    workspaceId,
    "Invitation:CREATE",
  );

  // The owner leads the list; the account a membership points to may have been deleted.
  const members = data
    .map((membership) => ({
      ...membership,
      name: membership.user?.name ?? "Unknown user",
      email: membership.user?.email ?? "",
    }))
    .sort(
      (a, b) =>
        (b.role === WORKSPACE_ROLES.OWNER) - (a.role === WORKSPACE_ROLES.OWNER),
    );
  const search = query.trim().toLowerCase();
  const visible = search
    ? members.filter((member) =>
        [member.name, member.email, roleLabel(member.role)].some((value) =>
          value.toLowerCase().includes(search),
        ),
      )
    : members;

  const copyEmail = (email) => {
    clipboard.copy(email);
    showNotification({ title: "Email copied", type: "success" });
  };

  return (
    <SettingsSection
      title="Members"
      description={
        isLoading
          ? "People who can open this workspace and what they can do."
          : `${pluralize(members.length, "person", "people")} can open this workspace.`
      }
      action={
        <Group gap="xs" wrap="nowrap">
          {canInvite && (
            <Button
              component={WorkspaceLink}
              to="/invitations?edit=new"
              variant="default"
              size="xs"
              leftSection={<IconMailPlus size={14} />}
            >
              Invite
            </Button>
          )}
          {isSuperAdmin(auth) && can("CREATE") && (
            <Button
              size="xs"
              leftSection={<IconUserPlus size={14} />}
              onClick={() => setAdding(true)}
            >
              Add member
            </Button>
          )}
        </Group>
      }
      flush
    >
      {members.length > 5 && (
        <div className={classes.listToolbar}>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search name, email or role"
          />
        </div>
      )}

      {isLoading ? (
        <Group justify="center" py="xl">
          <Loader size="sm" />
        </Group>
      ) : visible.length ? (
        visible.map((member) => {
          const isOwner = member.role === WORKSPACE_ROLES.OWNER;
          const isYou = member.user?._id === auth?.id;
          // The owner and your own membership are changed elsewhere, never from this list.
          const locked = isOwner || isYou;

          return (
            <div key={member._id} className={classes.listRow}>
              <UserAvatar name={member.name} size={36} />
              <div className={classes.listText}>
                <Group gap={6} wrap="nowrap">
                  <Highlight
                    highlight={search}
                    size="sm"
                    fw={500}
                    truncate
                    tt="capitalize"
                  >
                    {member.name}
                  </Highlight>
                  {isYou && (
                    <Badge size="xs" variant="light" style={{ flexShrink: 0 }}>
                      You
                    </Badge>
                  )}
                </Group>
                <Text size="xs" c="dimmed" truncate>
                  {member.email || "This account no longer exists"}
                  {member.joinedAt && ` Â· ${joinedLabel(member.joinedAt)}`}
                </Text>
              </div>

              {can("UPDATE") && !locked ? (
                <Select
                  aria-label={`Role of ${member.name}`}
                  size="xs"
                  w={{ base: 100, xs: 128 }}
                  allowDeselect={false}
                  comboboxProps={{ width: 260, position: "bottom-end" }}
                  data={ASSIGNABLE_ROLES}
                  value={member.role}
                  disabled={
                    updateMutation.isPending &&
                    updateMutation.variables?.id === member._id
                  }
                  onChange={(role) =>
                    updateMutation.mutate({ id: member._id, role })
                  }
                  renderOption={({ option }) => (
                    <div>
                      <Text size="sm">{option.label}</Text>
                      <Text size="xs" c="dimmed">
                        {option.description}
                      </Text>
                    </div>
                  )}
                />
              ) : (
                <Badge
                  variant={isOwner ? "light" : "default"}
                  tt="none"
                  w={{ base: 100, xs: 128 }}
                >
                  {roleLabel(member.role)}
                </Badge>
              )}

              <RowActions
                items={[
                  member.email && {
                    label: "Copy email",
                    icon: IconCopy,
                    onClick: () => copyEmail(member.email),
                  },
                  can("DELETE") &&
                    !locked && {
                      label: "Remove from workspace",
                      icon: IconUserMinus,
                      color: "red",
                      onClick: () => setRemoving(member),
                    },
                ]}
              />
            </div>
          );
        })
      ) : (
        <Text size="sm" c="dimmed" ta="center" py="xl">
          {search ? "No one matches your search." : "No members yet."}
        </Text>
      )}

      {adding && (
        <AddMemberModal
          memberIds={new Set(members.map((member) => member.user?._id))}
          onClose={() => setAdding(false)}
        />
      )}

      <ConfirmDialog
        opened={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => deleteMutation.mutate(removing._id)}
        title="Remove member"
        message={`${removing?.name} will lose access to this workspace right away. You can invite them again later.`}
        confirmLabel="Remove"
      />
    </SettingsSection>
  );
};

export default MembersSettings;
