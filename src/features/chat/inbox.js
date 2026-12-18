import {
  IconCircleCheck,
  IconCircleDashed,
  IconClock,
  IconFlame,
  IconInbox,
  IconUserCircle,
  IconUserQuestion,
} from "@tabler/icons-react";

export const INBOX_VIEWS = [
  { id: "all", label: "All conversations", icon: IconInbox },
  { id: "mine", label: "My conversations", icon: IconUserCircle },
  { id: "unassigned", label: "Unassigned", icon: IconUserQuestion },
  { id: "priority", label: "Priority", icon: IconFlame },
];

export const STATUS_VIEWS = [
  { id: "open", label: "Open", icon: IconCircleDashed },
  { id: "pending", label: "Pending", icon: IconClock },
  { id: "resolved", label: "Resolved", icon: IconCircleCheck },
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "priority", label: "Priority" },
];

const PRIORITY_RANK = { urgent: 0, high: 1, normal: 2, low: 3 };

/** Conversations (as toConversation shapes them) in an inbox view. */
export const matchesInbox = (conversation, inbox, userId) => {
  switch (inbox) {
    case "mine":
      return conversation.assigneeId === userId;
    case "unassigned":
      return !conversation.assigneeId;
    case "priority":
      return (
        conversation.priority === "urgent" || conversation.priority === "high"
      );
    default:
      return true;
  }
};

export const matchesQuery = (conversation, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [
    conversation.contact?.name,
    conversation.contact?.email,
    conversation.subject,
    conversation.website,
    conversation.last?.body,
  ].some((value) => value?.toLowerCase().includes(q));
};

export const sortConversations = (conversations, sort) => {
  const byActivity = (a, b) =>
    (b.lastActivityAt ?? "").localeCompare(a.lastActivityAt ?? "");
  const sorted = [...conversations];
  if (sort === "oldest") return sorted.sort((a, b) => -byActivity(a, b));
  if (sort === "priority") {
    return sorted.sort(
      (a, b) =>
        (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) ||
        byActivity(a, b),
    );
  }
  return sorted.sort(byActivity);
};

/** Open + pending conversations an agent still has to read. */
export const countUnread = (rawConversations) =>
  (rawConversations ?? []).filter(
    (conversation) =>
      conversation.agentUnreadCount > 0 && conversation.status !== "closed",
  ).length;
