import { visitorField, visitorName, visitorWebsite } from "./VISITOR";

/**
 * Shapes the backend's conversation and message records (/:slug/conversations,
 * /:slug/messages) the way the inbox renders them.
 */

/** A populated reference's id, or the id itself. */
export const idOf = (value) =>
  (value && typeof value === "object" ? (value._id ?? value.id) : value) ??
  null;

/** The backend stores names lowercase; "sara ahmed" → "Sara Ahmed". */
export const personName = (name) =>
  typeof name === "string" && name.trim()
    ? name.replace(/(^|\s)(\p{Ll})/gu, (match) => match.toUpperCase())
    : null;

// The backend says "closed"; the inbox calls it Resolved.
const STATUS_FROM_API = { open: "open", pending: "pending", closed: "resolved" };
export const STATUS_TO_API = { open: "open", pending: "pending", resolved: "closed" };

/** The visitor behind a conversation, as the chat panels show them. */
export const toContact = (visitor) => {
  if (!visitor || typeof visitor !== "object") return null;
  return {
    id: idOf(visitor),
    name: visitorName(visitor),
    email: visitorField(visitor.email),
    phone: visitorField(visitor.phone),
    online: Boolean(visitor.isOnline),
    currentPage: visitorField(visitor.currentPage),
    referrer: visitorField(visitor.referrer),
    country: visitorField(visitor.country),
    language: visitorField(visitor.language),
    browser: visitorField(visitor.browser),
    os: visitorField(visitor.operatingSystem),
    device: visitorField(visitor.device),
    sessionCount: visitor.sessionCount ?? null,
    lastSeenAt: visitor.lastSeenAt ?? null,
    raw: visitor,
  };
};

/** Stands in for a visitor the backend didn't send (deleted, or not populated). */
const missingContact = (id) => ({
  ...toContact({ _id: id ?? "unknown" }),
  name: "Unknown visitor",
});

/** The latest message's text, when the list populates `lastMessage`. */
const lastMessageText = (lastMessage) =>
  lastMessage && typeof lastMessage === "object"
    ? {
        body: lastMessage.content ?? "",
        fromAgent: lastMessage.senderType === "user",
        system: lastMessage.senderType === "system",
      }
    : null;

export const toConversation = (raw) => ({
  id: raw._id,
  status: STATUS_FROM_API[raw.status] ?? "open",
  priority: raw.priority ?? "normal",
  subject: visitorField(raw.subject),
  tags: Array.isArray(raw.tags) ? raw.tags : [],
  assigneeId: idOf(raw.assignedTo),
  contactId: idOf(raw.visitor),
  contact: toContact(raw.visitor) ?? missingContact(idOf(raw.visitor)),
  website:
    raw.website && typeof raw.website === "object"
      ? visitorWebsite({ website: raw.website })
      : null,
  startedPage: visitorField(raw.startedPage),
  unread: raw.agentUnreadCount ?? 0,
  messageCount: raw.messageCount ?? 0,
  last: lastMessageText(raw.lastMessage),
  lastActivityAt: raw.lastMessageAt ?? raw.updatedAt ?? raw.createdAt,
  createdAt: raw.createdAt,
  closedAt: raw.closedAt ?? null,
});

const deliveryStatus = (raw) => {
  if (raw.readAt) return "read";
  if (raw.deliveredAt) return "delivered";
  return "sent";
};

const MESSAGE_TYPES = { visitor: "incoming", user: "outgoing", system: "event" };

export const toMessage = (raw) => {
  const sender = raw.sender && typeof raw.sender === "object" ? raw.sender : null;
  return {
    id: raw._id,
    conversationId: idOf(raw.conversation),
    type:
      raw.type === "system" ? "event" : (MESSAGE_TYPES[raw.senderType] ?? "incoming"),
    body: raw.content ?? "",
    authorId: idOf(raw.sender),
    authorName: personName(sender?.name),
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    createdAt: raw.createdAt,
    status: deliveryStatus(raw),
  };
};

/** One conversation's messages, oldest first. */
export const toThread = (rawMessages, conversationId) =>
  (rawMessages ?? [])
    .filter((message) => idOf(message.conversation) === conversationId)
    .map(toMessage)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
