import {
  Badge,
  Button,
  EmptyState,
  Group,
  Highlight,
  Loader,
  SegmentedControl,
  Text,
} from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import {
  IconBan,
  IconClockHour4,
  IconCopy,
  IconMailPlus,
  IconPencil,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import {
  useDeleteInvitationMutation,
  useGetAllInvitationsQuery,
  useUpdateInvitationMutation,
} from "../api/invitation";
import ConfirmDialog from "../components/ConfirmDialog";
import Page from "../components/Page";
import RowActions from "../components/RowActions";
import SearchInput from "../components/SearchInput";
import TablePagination from "../components/TablePagination";
import UserAvatar from "../components/UserAvatar";
import INVITATION, {
  INVITATION_STATUS,
  expiryFromNow,
  invitationStatus,
  invitationStatusMeta,
  isExpiringSoon,
  timeLeft,
} from "../constants/INVITATION";
import { roleLabel } from "../constants/ROLES";
import InvitationFormModal from "../features/invitations/InvitationFormModal";
import useFilters from "../hooks/useFilters";
import useNow from "../hooks/useNow";
import useTableQuery from "../hooks/useTableQuery";
import { showNotification } from "../notifications/showNotification";
import formatRelative from "../utils/formatRelative";
import pluralize from "../utils/pluralize";
import classes from "./InvitationsPage.module.css";

const SEARCH_FIELDS = ["email", "inviterName", "role"];
const NO_INVITATIONS = [];

// Invitations that can be made pending again for a fresh validity period.
const RENEWABLE = new Set([
  INVITATION_STATUS.EXPIRED,
  INVITATION_STATUS.REVOKED,
]);

const CONFIRM = {
  revoke: ({ email }) => ({
    title: "Revoke invitation",
    message: `The link sent to ${email} will stop working. You can renew the invitation later.`,
    confirmLabel: "Revoke",
  }),
  delete: ({ email, status }) => ({
    title: "Delete invitation",
    message:
      status === INVITATION_STATUS.PENDING
        ? `The link sent to ${email} will stop working and the invitation will be removed from this list.`
        : `The invitation for ${email} will be removed from this list.`,
    confirmLabel: "Delete",
  }),
};

// Reads inside a sentence: "2h ago", "yesterday", "on Mar 4".
const relative = (date, now) => {
  const text = formatRelative(date, now);
  return /\d$/.test(text) ? `on ${text}` : text.toLowerCase();
};

/** The second line of a row: who invited them, and where the invitation stands. */
const InvitationTimeline = ({ invitation, now }) => {
  const { status } = invitation;

  let when = null;
  if (status === INVITATION_STATUS.PENDING) {
    when = (
      <Text
        span
        inherit
        c={isExpiringSoon(invitation.expiresAt, now) ? "orange" : undefined}
      >
        <IconClockHour4 size={12} className={classes.inlineIcon} />
        Expires in {timeLeft(invitation.expiresAt, now)}
      </Text>
    );
  } else if (status === INVITATION_STATUS.EXPIRED) {
    when = `Expired ${relative(invitation.expiresAt, now)}`;
  } else if (status === INVITATION_STATUS.ACCEPTED && invitation.acceptedAt) {
    when = `Joined ${relative(invitation.acceptedAt, now)}`;
  } else if (status === INVITATION_STATUS.REVOKED) {
    when = `Revoked ${relative(invitation.revokedAt ?? invitation.updatedAt, now)}`;
  }

  return (
    <Text size="xs" c="dimmed" className={classes.meta}>
      <span>
        Invited {relative(invitation.createdAt, now)}
        {invitation.inviterName && (
          <>
            {" "}
            by{" "}
            <Text span inherit tt="capitalize">
              {invitation.inviterName}
            </Text>
          </>
        )}
      </span>
      {when && <span className={classes.when}>{when}</span>}
    </Text>
  );
};

const InvitationsPage = () => {
  const { filters, setFilters } = useFilters();
  const { edit: editId } = filters;
  const { data = NO_INVITATIONS, isLoading } = useGetAllInvitationsQuery();
  const deleteMutation = useDeleteInvitationMutation();
  const updateMutation = useUpdateInvitationMutation();
  const [confirming, setConfirming] = useState(null);
  const clipboard = useClipboard();
  const now = useNow();

  // `status` accounts for expiry; `inviterName` is flattened so search can use it.
  const invitations = useMemo(
    () =>
      data.map((invitation) => ({
        ...invitation,
        status: invitationStatus(invitation, now),
        inviterName: invitation.invitedBy?.name ?? "",
      })),
    [data, now],
  );
  const table = useTableQuery(invitations, {
    searchFields: SEARCH_FIELDS,
    initialFilters: { status: null },
    initialSort: { key: "createdAt", direction: "desc" },
    pageSize: 10,
  });

  const editing =
    editId && editId !== "new"
      ? invitations.find((invitation) => invitation._id === editId)
      : null;
  const counts = INVITATION.STATUSES.reduce(
    (result, { value }) => ({
      ...result,
      [value]:
        value === "all"
          ? invitations.length
          : invitations.filter((invitation) => invitation.status === value)
              .length,
    }),
    {},
  );
  const query = table.query.trim();

  const copyEmail = (email) => {
    clipboard.copy(email);
    showNotification({ title: "Email copied", type: "success" });
  };

  return (
    <Page
      title="Invitations"
      description={
        isLoading
          ? "Invite teammates to this workspace"
          : `${pluralize(counts.pending, "pending invitation")} · ${counts.accepted} accepted`
      }
      actions={
        <Button
          leftSection={<IconMailPlus size={14} />}
          onClick={() => setFilters({ edit: "new" })}
        >
          Invite people
        </Button>
      }
    >
      <div className={classes.panel}>
        <div className={classes.toolbar}>
          <SearchInput
            value={table.query}
            onChange={table.setQuery}
            placeholder="Search email, role or inviter"
            w={{ base: "100%", sm: 300 }}
          />
          <SegmentedControl
            size="xs"
            ml={{ sm: "auto" }}
            className={classes.statusFilter}
            value={table.filters.status ?? "all"}
            onChange={(value) =>
              table.setFilter("status", value === "all" ? null : value)
            }
            data={INVITATION.STATUSES.map((status) => ({
              value: status.value,
              label: `${status.label} · ${counts[status.value]}`,
            }))}
          />
        </div>

        {table.pageItems.length ? (
          <ul className={classes.list}>
            {table.pageItems.map((invitation) => {
              const meta = invitationStatusMeta(invitation.status);
              const isPending = invitation.status === INVITATION_STATUS.PENDING;
              const canRenew = RENEWABLE.has(invitation.status);

              return (
                <li
                  key={invitation._id}
                  className={classes.item}
                  data-muted={!isPending || undefined}
                >
                  <UserAvatar
                    name={invitation.email}
                    size={36}
                    className={classes.avatar}
                  />
                  <div className={classes.body}>
                    <Highlight
                      highlight={query}
                      size="sm"
                      fw={600}
                      className={classes.email}
                    >
                      {invitation.email}
                    </Highlight>
                    <InvitationTimeline invitation={invitation} now={now} />
                  </div>
                  <Group gap="xs" wrap="nowrap" className={classes.badges}>
                    <Badge variant="default" tt="none">
                      {roleLabel(invitation.role)}
                    </Badge>
                    <Badge variant="light" color={meta.color} tt="none" w={84}>
                      {meta.label}
                    </Badge>
                  </Group>
                  <RowActions
                    items={[
                      isPending && {
                        label: "Edit",
                        icon: IconPencil,
                        onClick: () => setFilters({ edit: invitation._id }),
                      },
                      canRenew && {
                        label: "Renew invitation",
                        icon: IconRefresh,
                        onClick: () =>
                          updateMutation.mutate({
                            id: invitation._id,
                            status: INVITATION_STATUS.PENDING,
                            expiresAt: expiryFromNow(INVITATION.VALIDITY_DAYS),
                          }),
                      },
                      {
                        label: "Copy email",
                        icon: IconCopy,
                        onClick: () => copyEmail(invitation.email),
                      },
                      { divider: true },
                      isPending && {
                        label: "Revoke invitation",
                        icon: IconBan,
                        color: "red",
                        onClick: () =>
                          setConfirming({ action: "revoke", invitation }),
                      },
                      {
                        label: "Delete",
                        icon: IconTrash,
                        color: "red",
                        onClick: () =>
                          setConfirming({ action: "delete", invitation }),
                      },
                    ]}
                  />
                </li>
              );
            })}
          </ul>
        ) : isLoading ? (
          <Group justify="center" py="xl">
            <Loader size="sm" />
          </Group>
        ) : (
          <EmptyState
            size="sm"
            withIndicatorBackground
            icon={<IconMailPlus size={20} />}
            title={
              table.isFiltered
                ? "No matching invitations"
                : "No invitations yet"
            }
            description={
              table.isFiltered
                ? "Try another search or status."
                : "Invite teammates by email. They get a link to join this workspace with the role you pick."
            }
            className={classes.empty}
          >
            {!table.isFiltered && (
              <Button
                variant="default"
                mt="md"
                leftSection={<IconMailPlus size={14} />}
                onClick={() => setFilters({ edit: "new" })}
              >
                Invite your first teammate
              </Button>
            )}
          </EmptyState>
        )}

        {table.total > 0 && <TablePagination state={table} />}
      </div>

      {(editId === "new" || editing) && (
        <InvitationFormModal
          key={editId}
          invitation={editing}
          invitations={invitations}
          onClose={() => setFilters({ edit: null })}
        />
      )}

      <ConfirmDialog
        opened={Boolean(confirming)}
        onClose={() => setConfirming(null)}
        onConfirm={() =>
          confirming.action === "revoke"
            ? updateMutation.mutate({
                id: confirming.invitation._id,
                status: INVITATION_STATUS.REVOKED,
              })
            : deleteMutation.mutate(confirming.invitation._id)
        }
        {...(confirming && CONFIRM[confirming.action](confirming.invitation))}
      />
    </Page>
  );
};

export default InvitationsPage;
