import {
  Badge,
  Button,
  EmptyState,
  Group,
  Loader,
  Text,
  Tooltip,
} from "@mantine/core";
import {
  IconEye,
  IconMessage,
  IconMessagePlus,
  IconRadar2,
  IconTrash,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  useCreateConversationMutation,
  useGetAllConversationsQuery,
} from "../api/conversation";
import {
  useDeleteVisitorMutation,
  useGetAllVisitorsQuery,
} from "../api/visitor";
import ConfirmDialog from "../components/ConfirmDialog";
import DataTable from "../components/DataTable";
import FilterSelect from "../components/FilterSelect";
import Page from "../components/Page";
import RowActions from "../components/RowActions";
import SearchInput from "../components/SearchInput";
import StatusBadge from "../components/StatusBadge";
import UserAvatar from "../components/UserAvatar";
import VISITOR, {
  countryName,
  referrerHost,
  urlPath,
  visitorName,
  visitorSoftware,
  visitorStatus,
  visitorWebsite,
} from "../constants/VISITOR";
import VisitorDrawer from "../features/visitors/VisitorDrawer";
import useFilters from "../hooks/useFilters";
import useNow from "../hooks/useNow";
import useTableQuery from "../hooks/useTableQuery";
import useWorkspacePath from "../hooks/useWorkspacePath";
import formatDate from "../utils/formatDate";
import formatRelative from "../utils/formatRelative";
import pluralize from "../utils/pluralize";
import classes from "./VisitorsPage.module.css";

const SEARCH_FIELDS = [
  "displayName",
  "email",
  "countryLabel",
  "currentPath",
  "referrerLabel",
];
const NO_VISITORS = [];
const NO_CONVERSATIONS = [];

/** A populated reference's id, or the id itself. */
const idOf = (value) => value?._id ?? value ?? null;

const VisitorsPage = () => {
  const { filters, setFilters } = useFilters();
  const { view: viewId } = filters;
  const { data = NO_VISITORS, isLoading } = useGetAllVisitorsQuery();
  const { data: conversations = NO_CONVERSATIONS } =
    useGetAllConversationsQuery();
  const deleteMutation = useDeleteVisitorMutation();
  const createConversation = useCreateConversationMutation();
  const navigate = useNavigate();
  const toWorkspace = useWorkspacePath();
  const [deleting, setDeleting] = useState(null);
  const now = useNow();

  // Each visitor's conversation that's still going (open or pending), by visitor id.
  const activeConversations = useMemo(() => {
    const byVisitor = new Map();
    for (const conversation of conversations)
      if (conversation.status !== "closed")
        byVisitor.set(idOf(conversation.visitor), idOf(conversation));
    return byVisitor;
  }, [conversations]);

  // A conversation needs the website and widget the visitor came through.
  const canStart = (visitor) =>
    Boolean(idOf(visitor.website) && idOf(visitor.widget));

  // Opens the visitor's ongoing conversation in Chat, or starts one; the agent writes
  // the first message there.
  const startConversation = (visitor) => {
    const openChat = (id) => navigate(toWorkspace(`/chat/${id}`));
    const existing = activeConversations.get(visitor._id);
    if (existing) return openChat(existing);
    createConversation.mutate(
      {
        website: idOf(visitor.website),
        widget: idOf(visitor.widget),
        visitor: visitor._id,
      },
      { onSuccess: (conversation) => openChat(idOf(conversation)) },
    );
  };

  // Display values are flattened so the table can search, filter and sort on them.
  const rows = useMemo(
    () =>
      data.map((visitor) => ({
        ...visitor,
        displayName: visitorName(visitor),
        status: visitorStatus(visitor),
        websiteLabel: visitorWebsite(visitor),
        countryLabel: countryName(visitor.country),
        currentPath: urlPath(visitor.currentPage),
        referrerLabel: referrerHost(visitor.referrer),
      })),
    [data],
  );
  const table = useTableQuery(rows, {
    searchFields: SEARCH_FIELDS,
    initialFilters: { status: null, websiteLabel: null },
    initialSort: { key: "lastSeenAt", direction: "desc" },
  });

  const online = rows.filter((visitor) => visitor.isOnline).length;
  const websites = [
    ...new Set(rows.map((visitor) => visitor.websiteLabel).filter(Boolean)),
  ].map((value) => ({ value, label: value }));
  const viewing = rows.find((visitor) => visitor._id === viewId);

  const deleteVisitor = () =>
    deleteMutation.mutate(deleting._id, {
      onSuccess: () => viewId === deleting._id && setFilters({ view: null }),
    });

  const columns = [
    {
      key: "displayName",
      header: "Visitor",
      sortable: true,
      render: (v) => (
        <Group gap="sm" wrap="nowrap">
          <UserAvatar name={v.displayName} presence={v.status} size={28} />
          <div>
            <Text size="sm" fw={500} lh={1.3}>
              {v.displayName}
            </Text>
            <Text size="xs" c="dimmed" lh={1.3}>
              {/* The email, unless it's already the name. */}
              {v.email && v.email !== v.displayName
                ? v.email
                : pluralize(v.sessionCount ?? 1, "session")}
            </Text>
          </div>
        </Group>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (v) => <StatusBadge status={v.status} />,
    },
    {
      key: "currentPath",
      header: "Current page",
      render: (v) => (
        <div className={classes.page}>
          <Text size="sm" truncate c={v.isOnline ? undefined : "dimmed"}>
            {v.currentPath ?? "—"}
          </Text>
          <Text size="xs" c="dimmed" truncate>
            {v.websiteLabel}
          </Text>
        </div>
      ),
    },
    {
      key: "countryLabel",
      header: "Location",
      sortable: true,
      render: (v) =>
        v.countryLabel ? (
          <Group gap={6} wrap="nowrap">
            <Badge
              variant="default"
              size="xs"
              ff="monospace"
              style={{ flexShrink: 0 }}
            >
              {v.country.toUpperCase()}
            </Badge>
            <Text size="sm">{v.countryLabel}</Text>
          </Group>
        ) : (
          <Text size="sm" c="dimmed">
            Unknown
          </Text>
        ),
    },
    {
      key: "referrerLabel",
      header: "Referrer",
      sortable: true,
      render: (v) => (
        <Text size="sm" c="dimmed">
          {v.referrerLabel}
        </Text>
      ),
    },
    {
      key: "browser",
      header: "Browser / OS",
      render: (v) => (
        <Text size="sm" c="dimmed">
          {visitorSoftware(v) ?? "Unknown"}
        </Text>
      ),
    },
    {
      key: "lastSeenAt",
      header: "Last seen",
      sortable: true,
      render: (v) => (
        <Tooltip label={`First seen ${formatDate(v.firstSeenAt)}`}>
          <Text size="sm" c="dimmed">
            {v.isOnline ? "Now" : formatRelative(v.lastSeenAt, now)}
          </Text>
        </Tooltip>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      hideHeader: true,
      width: 48,
      align: "right",
      render: (v) => (
        <RowActions
          items={[
            {
              label: "View details",
              icon: IconEye,
              onClick: () => setFilters({ view: v._id }),
            },
            activeConversations.has(v._id)
              ? {
                  label: "Open conversation",
                  icon: IconMessage,
                  onClick: () => startConversation(v),
                }
              : {
                  label: "Start conversation",
                  icon: IconMessagePlus,
                  disabled: !canStart(v) || createConversation.isPending,
                  onClick: () => startConversation(v),
                },
            { divider: true },
            {
              label: "Delete",
              icon: IconTrash,
              color: "red",
              onClick: () => setDeleting(v),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <Page
      title="Visitors"
      description={
        isLoading
          ? "People on your connected websites"
          : `${pluralize(rows.length, "visitor")} across your connected websites`
      }
      actions={
        <Badge
          variant="light"
          color="green"
          size="lg"
          leftSection={<span className={classes.pulse} />}
        >
          {online} online now
        </Badge>
      }
    >
      <DataTable
        columns={columns}
        state={table}
        rowKey="_id"
        onRowClick={(v) => setFilters({ view: v._id })}
        minWidth={1000}
        toolbar={
          <>
            <SearchInput
              value={table.query}
              onChange={table.setQuery}
              placeholder="Search name, email, location or page"
            />
            <FilterSelect
              label="Status"
              data={VISITOR.STATUSES}
              value={table.filters.status}
              onChange={(value) => table.setFilter("status", value)}
              w={{ base: "100%", sm: 140 }}
            />
            <FilterSelect
              label="Website"
              data={websites}
              value={table.filters.websiteLabel}
              onChange={(value) => table.setFilter("websiteLabel", value)}
              w={{ base: "100%", sm: 170 }}
            />
          </>
        }
        emptyState={
          isLoading ? (
            <Loader size="sm" />
          ) : table.isFiltered ? (
            <EmptyState
              size="sm"
              withIndicatorBackground
              icon={<IconRadar2 size={20} />}
              title="No visitors match"
              description="Try another search or filter."
            >
              <Button variant="default" size="xs" mt="sm" onClick={table.reset}>
                Reset filters
              </Button>
            </EmptyState>
          ) : (
            <EmptyState
              size="sm"
              withIndicatorBackground
              icon={<IconRadar2 size={20} />}
              title="No visitors yet"
              description="Visitors appear here once a website with your widget gets traffic."
            />
          )
        }
      />

      <VisitorDrawer
        visitor={viewing}
        onClose={() => setFilters({ view: null })}
        onDelete={setDeleting}
        hasConversation={Boolean(
          viewing && activeConversations.has(viewing._id),
        )}
        canStart={Boolean(viewing && canStart(viewing))}
        starting={createConversation.isPending}
        onStartConversation={startConversation}
      />

      <ConfirmDialog
        opened={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={deleteVisitor}
        title="Delete visitor"
        message={`${deleting ? visitorName(deleting) : "This visitor"} and their details will be removed.`}
        confirmLabel="Delete visitor"
      />
    </Page>
  );
};

export default VisitorsPage;
