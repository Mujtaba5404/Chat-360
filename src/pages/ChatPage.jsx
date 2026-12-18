import { Center, Drawer, EmptyState, Kbd, Loader, Text } from "@mantine/core";
import {
  useDisclosure,
  useHotkeys,
  useLocalStorage,
  useMediaQuery,
} from "@mantine/hooks";
import { IconMessages } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import useWorkspacePath from "../hooks/useWorkspacePath";
import useFilters from "../hooks/useFilters";
import { useCurrentUser } from "../api/user";
import { useGetWorkspaceQuery } from "../api/workspace";
import { useGetAllMembershipsQuery } from "../api/membership";
import {
  useGetAllConversationsQuery,
  useUpdateConversationMutation,
} from "../api/conversation";
import {
  useCreateMessageMutation,
  useGetAllMessagesQuery,
} from "../api/message";
import { useSocketConnected, useVisitorTyping } from "../libs/socket";
import {
  personName,
  toConversation,
  toThread,
} from "../constants/CONVERSATION";
import ContactPanel from "../features/chat/ContactPanel";
import ConversationComposer from "../features/chat/ConversationComposer";
import ConversationHeader from "../features/chat/ConversationHeader";
import ConversationList from "../features/chat/ConversationList";
import InboxNav from "../features/chat/InboxNav";
import MessageList from "../features/chat/MessageList";
import {
  INBOX_VIEWS,
  STATUS_VIEWS,
  matchesInbox,
  matchesQuery,
  sortConversations,
} from "../features/chat/inbox";
import classes from "./ChatPage.module.css";

const NO_ITEMS = [];
// While the socket is down, the inbox polls instead.
const LIST_POLL_MS = 10_000;
const THREAD_POLL_MS = 4_000;

const ChatPage = () => {
  const { filters, setFilters } = useFilters();
  const { inbox: inboxParam, status: statusParam } = filters;
  const { conversationId, workspaceId } = useParams();
  const navigate = useNavigate();
  const toWorkspace = useWorkspacePath();
  const location = useLocation();
  const user = useCurrentUser();
  const { data: workspace } = useGetWorkspaceQuery(workspaceId);
  const live = useSocketConnected();
  const { data: rawConversations = NO_ITEMS, isLoading } =
    useGetAllConversationsQuery({
      refetchInterval: live ? false : LIST_POLL_MS,
    });
  const { data: memberships = NO_ITEMS } = useGetAllMembershipsQuery();
  const { data: rawMessages, isLoading: messagesLoading } =
    useGetAllMessagesQuery(conversationId, {
      refetchInterval: live ? false : THREAD_POLL_MS,
    });
  const createMessage = useCreateMessageMutation();
  const updateConversation = useUpdateConversationMutation();
  const visitorTyping = useVisitorTyping(conversationId);

  const inbox = inboxParam ?? "all";
  const status = statusParam ?? "open";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [navOpened, nav] = useDisclosure(false);
  // Panels are added as space allows: inbox nav column from 1536px, inline details from 1200px.
  const showNavColumn = useMediaQuery("(min-width: 96em)", undefined, {
    getInitialValueInEffect: false,
  });
  const isWide = useMediaQuery("(min-width: 75em)", undefined, {
    getInitialValueInEffect: false,
  });
  // Desktop remembers the details panel preference; on smaller screens it is an on-demand drawer.
  const [panelPinned, setPanelPinned] = useLocalStorage({
    key: "cm-chat-context-open",
    defaultValue: true,
  });
  const [drawerOpened, setDrawerOpened] = useState(false);
  const contextOpen = isWide ? panelPinned : drawerOpened;
  const setContextOpen = isWide ? setPanelPinned : setDrawerOpened;

  const conversations = useMemo(
    () => rawConversations.map(toConversation),
    [rawConversations],
  );

  // Workspace members can be assigned; the signed-in agent is always one of them.
  const agents = useMemo(() => {
    const members = memberships
      .filter((membership) => membership.user?._id)
      .map((membership) => ({
        id: membership.user._id,
        name:
          personName(membership.user.name) ?? membership.user.email ?? "Member",
        email: membership.user.email,
      }));
    if (user && !members.some((member) => member.id === user.id))
      members.unshift({
        id: user.id,
        name: personName(user.name) ?? user.email,
        email: user.email,
      });
    return members;
  }, [memberships, user]);
  const userById = useMemo(
    () => new Map(agents.map((agent) => [agent.id, agent])),
    [agents],
  );

  const inInbox = useMemo(
    () => conversations.filter((c) => matchesInbox(c, inbox, user?.id)),
    [conversations, inbox, user?.id],
  );
  const visible = useMemo(
    () =>
      sortConversations(
        inInbox.filter((c) => c.status === status && matchesQuery(c, query)),
        sort,
      ),
    [inInbox, status, query, sort],
  );

  const inboxCounts = useMemo(() => {
    const active = conversations.filter((c) => c.status !== "resolved");
    return Object.fromEntries(
      INBOX_VIEWS.map((view) => [
        view.id,
        active.filter((c) => matchesInbox(c, view.id, user?.id)).length,
      ]),
    );
  }, [conversations, user?.id]);
  const statusCounts = Object.fromEntries(
    STATUS_VIEWS.map((s) => [
      s.id,
      inInbox.filter((c) => c.status === s.id).length,
    ]),
  );

  const selected = conversations.find((c) => c.id === conversationId);
  const contact = selected?.contact;
  const messages = useMemo(
    () => (selected ? toThread(rawMessages, selected.id) : NO_ITEMS),
    [rawMessages, selected],
  );
  const history = selected
    ? conversations.filter(
        (c) => c.contactId === selected.contactId && c.id !== selected.id,
      )
    : NO_ITEMS;

  const open = (id) =>
    navigate({ pathname: toWorkspace(`/chat/${id}`), search: location.search });
  const close = () =>
    navigate({ pathname: toWorkspace("/chat"), search: location.search });

  const step = (delta) => {
    if (!visible.length) return;
    const index = visible.findIndex((c) => c.id === conversationId);
    const next =
      visible[Math.min(visible.length - 1, Math.max(0, index + delta))];
    if (next) open(next.id);
  };
  useHotkeys([
    ["j", () => step(1)],
    ["k", () => step(-1)],
  ]);

  const handleSend = (content, resolve) => {
    const id = selected.id;
    const wasResolved = selected.status === "resolved";
    createMessage.mutate(
      { conversation: id, content },
      {
        onSuccess: () => {
          if (resolve) updateConversation.mutate({ id, status: "closed" });
          // A reply reopens a resolved conversation.
          else if (wasResolved) updateConversation.mutate({ id, status: "open" });
        },
      },
    );
  };

  const inboxTitle =
    INBOX_VIEWS.find((v) => v.id === inbox)?.label ?? "Conversations";
  const statusLabel = STATUS_VIEWS.find((s) => s.id === status)?.label;

  const inboxNav = (
    <InboxNav
      inbox={inbox}
      status={status}
      inboxCounts={inboxCounts}
      statusCounts={statusCounts}
      onInboxChange={(id) => {
        setFilters({ inbox: id === "all" ? null : id });
        nav.close();
      }}
      onStatusChange={(id) => {
        setFilters({ status: id === "open" ? null : id });
        nav.close();
      }}
    />
  );

  const contactPanel = selected && contact && (
    <ContactPanel
      key={contact.id}
      conversation={selected}
      contact={contact}
      history={history}
      agents={agents}
      onOpenConversation={open}
      onClose={() => setContextOpen(false)}
    />
  );

  const emptyConversation = () => {
    if (conversationId && isLoading)
      return <Loader size="sm" />;
    return (
      <EmptyState
        size="sm"
        withIndicatorBackground
        icon={<IconMessages size={20} />}
        title={conversationId ? "Conversation not found" : "Select a conversation"}
        description={
          <Text size="sm" c="dimmed" component="span">
            Use <Kbd>J</Kbd> and <Kbd>K</Kbd> to move between conversations.
          </Text>
        }
      />
    );
  };

  return (
    <div
      className={classes.inbox}
      data-view={selected ? "conversation" : "list"}
    >
      {showNavColumn ? (
        <aside className={classes.nav}>{inboxNav}</aside>
      ) : (
        <Drawer
          opened={navOpened}
          onClose={nav.close}
          position="left"
          size={260}
          padding={0}
          withCloseButton={false}
        >
          {inboxNav}
        </Drawer>
      )}

      <section className={classes.list} aria-label="Conversations">
        <ConversationList
          title={`${inboxTitle} · ${statusLabel}`}
          conversations={visible}
          loading={isLoading}
          userById={userById}
          selectedId={conversationId}
          onSelect={open}
          query={query}
          onQueryChange={setQuery}
          sort={sort}
          onSortChange={setSort}
          onOpenNav={showNavColumn ? undefined : nav.open}
        />
      </section>

      <section className={classes.conversation} aria-label="Conversation">
        {selected && contact ? (
          <>
            <ConversationHeader
              conversation={selected}
              contact={contact}
              assignee={userById.get(selected.assigneeId)}
              agents={agents}
              currentUser={user}
              onBack={close}
              contextOpen={contextOpen}
              onToggleContext={() => setContextOpen((value) => !value)}
            />
            <MessageList
              key={selected.id}
              messages={messages}
              loading={messagesLoading}
              contact={contact}
              userById={userById}
              visitorTyping={visitorTyping}
            />
            <ConversationComposer
              key={`composer-${selected.id}`}
              conversation={selected}
              contact={contact}
              currentUser={user}
              workspaceName={workspace?.title}
              sending={createMessage.isPending}
              onSend={handleSend}
            />
          </>
        ) : (
          <Center h="100%" p="lg">
            {emptyConversation()}
          </Center>
        )}
      </section>

      {isWide
        ? contextOpen &&
          contactPanel && (
            <aside className={classes.context}>{contactPanel}</aside>
          )
        : contactPanel && (
            <Drawer
              opened={contextOpen}
              onClose={() => setContextOpen(false)}
              position="right"
              size={340}
              padding={0}
              withCloseButton={false}
            >
              {contactPanel}
            </Drawer>
          )}
    </div>
  );
};

export default ChatPage;
