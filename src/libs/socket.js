import { io } from "socket.io-client";
import { SERVER_URL } from "../constants/SERVER_URL";
import SOCKET_EVENTS from "../constants/SOCKET_EVENTS";
import { createStore } from "./store";

/**
 * The dashboard's one Socket.IO connection. In dev it goes through the Vite proxy
 * (vite.config.js), same origin as the API, so the httpOnly auth cookies ride along with
 * the handshake; in production `withCredentials` sends them cross-origin. The backend's
 * socketAuth picks the dashboard or widget check from `auth.type`.
 * useChatSocket connects it while a workspace is open.
 */
export const socket = io(import.meta.env.DEV ? undefined : SERVER_URL, {
  autoConnect: false,
  withCredentials: true,
  auth: { type: "dashboard" },
});

const TYPING_TIMEOUT = 8000;

/** `connected`: live updates arrive, so queries stop polling. `typing`: conversation ids. */
export const socketStore = createStore({ connected: false, typing: {} });

const setConnected = (connected) =>
  socketStore.setState((state) =>
    state.connected === connected ? state : { ...state, connected },
  );

socket.on("connect", () => setConnected(true));
socket.on("disconnect", () => setConnected(false));
socket.on("connect_error", (error) => {
  setConnected(false);
  console.warn("[socket]", error.message);
});

const typingTimers = new Map();

/** A visitor started or stopped typing; a start without a stop expires on its own. */
export const setTyping = (conversationId, typing) => {
  if (!conversationId) return;
  clearTimeout(typingTimers.get(conversationId));
  if (typing)
    typingTimers.set(
      conversationId,
      setTimeout(() => setTyping(conversationId, false), TYPING_TIMEOUT),
    );
  socketStore.setState((state) => {
    if (Boolean(state.typing[conversationId]) === typing) return state;
    const next = { ...state.typing };
    if (typing) next[conversationId] = true;
    else delete next[conversationId];
    return { ...state, typing: next };
  });
};

/** Tells the visitor the agent is (or stopped) typing. */
export const emitTyping = (conversationId, typing) => {
  if (!socket.connected || !conversationId) return;
  socket.emit(typing ? SOCKET_EVENTS.TYPING_START : SOCKET_EVENTS.TYPING_STOP, {
    conversationId,
  });
};

export const useSocketConnected = () =>
  socketStore.useStore((state) => state.connected);

export const useVisitorTyping = (conversationId) =>
  socketStore.useStore((state) => Boolean(state.typing[conversationId]));
