import {
  ActionIcon,
  Avatar,
  EmptyState,
  Loader,
  Menu,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import {
  IconArrowsSort,
  IconCheck,
  IconFlag,
  IconInbox,
  IconLayoutSidebarLeftExpand,
} from "@tabler/icons-react";
import SearchInput from "../../components/SearchInput";
import UserAvatar from "../../components/UserAvatar";
import useNow from "../../hooks/useNow";
import formatListTime from "../../utils/formatListTime";
import pluralize from "../../utils/pluralize";
import { PRIORITY_META } from "../../constants/STATUS";
import { SORT_OPTIONS } from "./inbox";
import classes from "./ConversationList.module.css";

/** The latest message when the backend sends it, else the subject or the count. */
const preview = (conversation) => {
  const { last } = conversation;
  if (last?.body) return last.fromAgent ? `Agent: ${last.body}` : last.body;
  if (conversation.subject) return conversation.subject;
  return conversation.messageCount
    ? pluralize(conversation.messageCount, "message")
    : "No messages yet";
};

const ConversationItem = ({ conversation, assignee, active, now, onSelect }) => {
  const { contact } = conversation;
  // Normal is the default, so only the levels that stand out get a flag.
  const priority =
    conversation.priority !== "normal" && PRIORITY_META[conversation.priority];
  const unread = conversation.unread > 0;

  return (
    <UnstyledButton
      className={classes.item}
      data-active={active || undefined}
      data-unread={unread || undefined}
      onClick={() => onSelect(conversation.id)}
      aria-current={active ? "true" : undefined}
    >
      <UserAvatar
        name={contact?.name}
        presence={contact?.online ? "online" : undefined}
        size={32}
      />
      <div className={classes.body}>
        <div className={classes.row}>
          <Text size="sm" fw={unread ? 600 : 500} truncate>
            {contact?.name ?? "Visitor"}
          </Text>
          <Text size="xs" c="dimmed" className={classes.time}>
            {formatListTime(conversation.lastActivityAt, now)}
          </Text>
        </div>
        <div className={classes.row}>
          <Text
            size="xs"
            c={unread ? undefined : "dimmed"}
            truncate
            className={classes.preview}
          >
            {preview(conversation)}
          </Text>
          {unread && (
            <span className={classes.unread}>{conversation.unread}</span>
          )}
        </div>
        <div className={classes.meta}>
          {priority && (
            <span
              className={classes.priority}
              style={{ color: `var(--mantine-color-${priority.color}-6)` }}
            >
              <IconFlag size={11} stroke={2.25} />
              {priority.label}
            </span>
          )}
          {conversation.website && (
            <span className={classes.channel}>{conversation.website}</span>
          )}
          {assignee ? (
            <Tooltip label={`Assigned to ${assignee.name}`}>
              <Avatar
                name={assignee.name}
                color="initials"
                size={16}
                className={classes.assignee}
              />
            </Tooltip>
          ) : (
            <span className={classes.unassigned}>Unassigned</span>
          )}
        </div>
      </div>
    </UnstyledButton>
  );
};

/** Panel 2: searchable, sortable conversation list. */
const ConversationList = ({
  title,
  conversations,
  loading,
  userById,
  selectedId,
  onSelect,
  query,
  onQueryChange,
  sort,
  onSortChange,
  onOpenNav,
}) => {
  const now = useNow();

  return (
    <div className={classes.root}>
      <div className={classes.header}>
        {onOpenNav && (
          <ActionIcon onClick={onOpenNav} aria-label="Show inboxes">
            <IconLayoutSidebarLeftExpand size={16} stroke={1.75} />
          </ActionIcon>
        )}
        <Text fw={600} size="md" truncate>
          {title}
        </Text>
        <Text size="xs" c="dimmed">
          {conversations.length}
        </Text>
        <Menu width={170}>
          <Menu.Target>
            <ActionIcon ml="auto" aria-label="Sort conversations">
              <IconArrowsSort size={16} stroke={1.75} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>Sort by</Menu.Label>
            {SORT_OPTIONS.map((option) => (
              <Menu.Item
                key={option.value}
                onClick={() => onSortChange(option.value)}
                rightSection={sort === option.value && <IconCheck size={14} />}
              >
                {option.label}
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
      </div>
      <div className={classes.search}>
        <SearchInput
          value={query}
          onChange={onQueryChange}
          placeholder="Search conversations"
          w="100%"
        />
      </div>
      <div className={classes.list}>
        {loading ? (
          <div className={classes.empty}>
            <Loader size="sm" />
          </div>
        ) : conversations.length ? (
          conversations.map((conversation) => (
            <ConversationItem
              key={conversation.id}
              conversation={conversation}
              assignee={userById.get(conversation.assigneeId)}
              active={conversation.id === selectedId}
              now={now}
              onSelect={onSelect}
            />
          ))
        ) : (
          <EmptyState
            size="sm"
            icon={<IconInbox size={20} />}
            withIndicatorBackground
            title={query ? "No matches" : "All caught up"}
            description={
              query
                ? "Try a different search."
                : "No conversations in this view."
            }
            className={classes.empty}
          />
        )}
      </div>
    </div>
  );
};

export default ConversationList;
