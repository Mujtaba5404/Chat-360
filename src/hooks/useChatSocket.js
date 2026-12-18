import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useParams } from "react-router";
import { idOf } from "../constants/CONVERSATION";
import SOCKET_EVENTS from "../constants/SOCKET_EVENTS";
import { setTyping, socket } from "../libs/socket";

const conversationIdOf = (payload) =>
  payload?.conversationId ??
  idOf(payload?.conversation) ??
  (payload?.senderType ? null : idOf(payload));

/**
 * Keeps the open workspace live: each backend event refetches what it changed. The
 * queries poll on their own while the socket is down (see useSocketConnected).
 */
const useChatSocket = () => {
  const { workspaceId } = useParams();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!workspaceId) return undefined;

    const refetch =
      (...keys) =>
      () =>
        keys.forEach((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        );
    const conversationsChanged = refetch("conversations", "messages");
    const messagesChanged = refetch("messages", "conversations");

    const handlers = {
      [SOCKET_EVENTS.CONVERSATION_CREATED]: conversationsChanged,
      [SOCKET_EVENTS.CONVERSATION_UPDATED]: conversationsChanged,
      [SOCKET_EVENTS.CONVERSATION_ASSIGNED]: conversationsChanged,
      [SOCKET_EVENTS.CONVERSATION_CLOSED]: conversationsChanged,
      [SOCKET_EVENTS.CONVERSATION_REOPENED]: conversationsChanged,
      [SOCKET_EVENTS.MESSAGE_CREATED]: (payload) => {
        // A visitor's message ends their typing.
        setTyping(conversationIdOf(payload), false);
        messagesChanged();
      },
      [SOCKET_EVENTS.MESSAGE_UPDATED]: messagesChanged,
      [SOCKET_EVENTS.MESSAGE_READ]: messagesChanged,
      [SOCKET_EVENTS.TYPING_START]: (payload) =>
        setTyping(conversationIdOf(payload), true),
      [SOCKET_EVENTS.TYPING_STOP]: (payload) =>
        setTyping(conversationIdOf(payload), false),
      [SOCKET_EVENTS.VISITOR_ONLINE]: refetch("visitors", "conversations"),
      [SOCKET_EVENTS.VISITOR_OFFLINE]: refetch("visitors", "conversations"),
      [SOCKET_EVENTS.VISITOR_UPDATED]: refetch("visitors", "conversations"),
      [SOCKET_EVENTS.WIDGET_CONFIG_UPDATED]: refetch("widgets"),
      [SOCKET_EVENTS.NOTIFICATION_CREATED]: refetch("notifications"),
    };

    Object.entries(handlers).forEach(([event, handler]) =>
      socket.on(event, handler),
    );
    // socketAuth picks the dashboard check from `type`; replacing auth must keep it.
    socket.auth = { type: "dashboard", workspace: workspaceId };
    socket.connect();

    return () => {
      Object.entries(handlers).forEach(([event, handler]) =>
        socket.off(event, handler),
      );
      socket.disconnect();
    };
  }, [workspaceId, queryClient]);
};

export default useChatSocket;
