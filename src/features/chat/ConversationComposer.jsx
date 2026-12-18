import {
  ActionIcon,
  Button,
  Menu,
  Popover,
  SimpleGrid,
  Text,
  TextInput,
  Textarea,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import {
  IconBolt,
  IconChevronUp,
  IconCircleCheck,
  IconInfoCircle,
  IconMoodSmile,
  IconSearch,
  IconSend,
} from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import fillTemplate from "../../utils/fillTemplate";
import EMOJIS from "../../constants/EMOJIS";
import {
  useGetAllCannedResponsesQuery,
  useRecordCannedUsageMutation,
} from "../../api/cannedResponse";
import { isVisibleTo, shortcutName } from "../../constants/CANNED_RESPONSE";
import { emitTyping } from "../../libs/socket";
import CannedResponsePicker from "./CannedResponsePicker";
import classes from "./Composer.module.css";

const MAX_PICKER_RESULTS = 8;
// Typing stops being reported after this long without a keystroke.
const TYPING_IDLE_MS = 3000;

const ConversationComposer = ({
  conversation,
  contact,
  currentUser,
  workspaceName,
  sending,
  onSend,
}) => {
  const textareaRef = useRef(null);
  const typingTimer = useRef(null);
  const [text, setText] = useState("");
  const [slashDismissed, setSlashDismissed] = useState(false);
  const [buttonQuery, setButtonQuery] = useState(null); // non-null while the picker is opened from the toolbar
  const [activeIndex, setActiveIndex] = useState(0);
  const [emojiOpened, setEmojiOpened] = useState(false);
  const { data: allResponses } = useGetAllCannedResponsesQuery();
  const recordUsage = useRecordCannedUsageMutation();
  const [auth] = useLocalStorage({
    key: "auth",
    getInitialValueInEffect: false,
  });
  // Active responses shared with the team, plus this agent's own private ones.
  const responses = useMemo(
    () =>
      (allResponses ?? []).filter(
        (response) => response.isActive && isVisibleTo(response, auth?.id),
      ),
    [allResponses, auth?.id],
  );

  const slashQuery = slashDismissed ? undefined : text.match(/^\/(\S*)$/)?.[1];
  const pickerOpen = slashQuery !== undefined || buttonQuery !== null;
  const query = (buttonQuery ?? slashQuery ?? "").toLowerCase();

  const matches = useMemo(
    () =>
      responses
        .filter(
          (r) =>
            shortcutName(r.shortcut).toLowerCase().startsWith(query) ||
            (r.title ?? "").toLowerCase().includes(query) ||
            r.content.toLowerCase().includes(query),
        )
        .slice(0, MAX_PICKER_RESULTS),
    [responses, query],
  );
  const highlighted = Math.min(activeIndex, Math.max(0, matches.length - 1));

  const variables = {
    customer_name: contact.name.split(" ")[0],
    agent_name: currentUser.name.split(" ")[0],
    company_name: workspaceName,
    customer_email: contact.email,
    ticket_id: `#${conversation.id.slice(-6).toUpperCase()}`,
  };

  const stopTyping = () => {
    if (!typingTimer.current) return;
    clearTimeout(typingTimer.current);
    typingTimer.current = null;
    emitTyping(conversation.id, false);
  };

  // Leaving the conversation ends the typing state.
  useEffect(
    () => () => {
      if (typingTimer.current) {
        clearTimeout(typingTimer.current);
        emitTyping(conversation.id, false);
      }
    },
    [conversation.id],
  );

  const reportTyping = (value) => {
    if (!value.trim()) {
      stopTyping();
      return;
    }
    if (!typingTimer.current) emitTyping(conversation.id, true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, TYPING_IDLE_MS);
  };

  const focusAt = (position) =>
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(position, position);
    });

  const updateText = (value) => {
    setText(value);
    setSlashDismissed(false);
    setActiveIndex(0);
    reportTyping(value);
  };

  const insertAtCursor = (snippet) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    updateText(text.slice(0, start) + snippet + text.slice(end));
    focusAt(start + snippet.length);
  };

  const selectResponse = (response) => {
    if (!response) return;
    const filled = fillTemplate(response.content, variables);
    recordUsage.mutate(response);
    if (buttonQuery !== null) {
      setButtonQuery(null);
      insertAtCursor(filled);
    } else {
      updateText(filled);
      focusAt(filled.length);
    }
  };

  const send = (resolve = false) => {
    const body = text.trim();
    if (!body || sending) return;
    stopTyping();
    onSend(body, resolve);
    setText("");
    setSlashDismissed(false);
    setActiveIndex(0);
  };

  // Shared arrow / enter / escape handling for the picker (from the textarea or the picker search).
  const handlePickerKeys = (event, close) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex(
        (highlighted + delta + matches.length) % Math.max(matches.length, 1),
      );
      return true;
    }
    if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      selectResponse(matches[highlighted]);
      return true;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return true;
    }
    return false;
  };

  const onTextareaKeyDown = (event) => {
    if (
      slashQuery !== undefined &&
      handlePickerKeys(event, () => setSlashDismissed(true))
    )
      return;
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      send();
    }
  };

  const empty = !text.trim();

  return (
    <div className={classes.root}>
      {conversation.status === "resolved" && (
        <Text size="xs" c="dimmed" className={classes.banner}>
          <IconInfoCircle size={14} /> This conversation is resolved. Sending a
          reply will reopen it.
        </Text>
      )}

      <Popover
        opened={pickerOpen}
        onDismiss={() =>
          buttonQuery !== null ? setButtonQuery(null) : setSlashDismissed(true)
        }
        position="top-start"
        width="target"
        offset={6}
        trapFocus={buttonQuery !== null}
        returnFocus
      >
        <Popover.Target>
          <div className={classes.box}>
            <div className={classes.boxHeader}>
              <Text size="xs" c="dimmed" truncate className={classes.hint}>
                Replying to {contact.name}
              </Text>
            </div>

            <Textarea
              ref={textareaRef}
              variant="unstyled"
              autosize
              minRows={2}
              maxRows={8}
              value={text}
              onChange={(event) => updateText(event.currentTarget.value)}
              onKeyDown={onTextareaKeyDown}
              onBlur={stopTyping}
              placeholder="Write a reply…"
              aria-label="Reply message"
              classNames={{ input: classes.input }}
            />

            <div className={classes.toolbar}>
              <Popover
                opened={emojiOpened}
                onDismiss={() => setEmojiOpened(false)}
                position="top-start"
                width={232}
              >
                <Popover.Target>
                  <Tooltip label="Emoji">
                    <ActionIcon
                      onClick={() => setEmojiOpened((o) => !o)}
                      aria-label="Insert emoji"
                    >
                      <IconMoodSmile size={16} stroke={1.75} />
                    </ActionIcon>
                  </Tooltip>
                </Popover.Target>
                <Popover.Dropdown p="xs">
                  <SimpleGrid cols={8} spacing={2}>
                    {EMOJIS.map((emoji) => (
                      <UnstyledButton
                        key={emoji}
                        className={classes.emoji}
                        aria-label={`Insert ${emoji}`}
                        onClick={() => {
                          insertAtCursor(emoji);
                          setEmojiOpened(false);
                        }}
                      >
                        {emoji}
                      </UnstyledButton>
                    ))}
                  </SimpleGrid>
                </Popover.Dropdown>
              </Popover>

              <Tooltip label="Canned responses  /">
                <ActionIcon
                  onClick={() => {
                    setActiveIndex(0);
                    setButtonQuery((current) => (current === null ? "" : null));
                  }}
                  aria-label="Insert canned response"
                >
                  <IconBolt size={16} stroke={1.75} />
                </ActionIcon>
              </Tooltip>

              <Button.Group ml="auto">
                <Button
                  size="xs"
                  leftSection={<IconSend size={14} />}
                  onClick={() => send()}
                  disabled={empty}
                  loading={sending}
                >
                  Send
                </Button>
                <Menu position="top-end" width={190}>
                  <Menu.Target>
                    <Button
                      size="xs"
                      px={6}
                      aria-label="More send options"
                      disabled={empty || sending}
                    >
                      <IconChevronUp size={14} />
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Item
                      leftSection={<IconCircleCheck size={14} />}
                      onClick={() => send(true)}
                    >
                      Send and resolve
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Button.Group>
            </div>
          </div>
        </Popover.Target>

        <Popover.Dropdown p={0}>
          {buttonQuery !== null && (
            <TextInput
              variant="unstyled"
              px="sm"
              className={classes.pickerSearch}
              leftSection={<IconSearch size={14} />}
              placeholder="Search canned responses"
              value={buttonQuery}
              onChange={(event) => {
                setButtonQuery(event.currentTarget.value);
                setActiveIndex(0);
              }}
              onKeyDown={(event) =>
                handlePickerKeys(event, () => setButtonQuery(null))
              }
              data-autofocus
              aria-label="Search canned responses"
            />
          )}
          <CannedResponsePicker
            responses={matches}
            activeIndex={highlighted}
            variables={variables}
            onSelect={selectResponse}
            onActiveChange={setActiveIndex}
          />
        </Popover.Dropdown>
      </Popover>
    </div>
  );
};

export default ConversationComposer;
