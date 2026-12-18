import {
  ActionIcon,
  Button,
  Center,
  Group,
  Indicator,
  Loader,
  Popover,
  ScrollArea,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconBell } from "@tabler/icons-react";
import { useNavigate } from "react-router";
import useWorkspacePath from "../hooks/useWorkspacePath";
import {
  useGetNotificationsQuery,
  useGetUnreadNotificationsCountQuery,
  useReadAllNotificationsMutation,
  useReadNotificationMutation,
} from "../api/notification";
import { useSocketConnected } from "../libs/socket";
import useNow from "../hooks/useNow";
import formatRelative from "../utils/formatRelative";
import classes from "./NotificationsMenu.module.css";

const PAGE = { page: 1, pageSize: 20 };
// Without the socket's notification.created, check for new ones now and then.
const POLL_MS = 30000;

/** Where a notification leads: its conversation, if it has one. */
const pathOf = (item) =>
  item.metadata?.conversationId ? `/chat/${item.metadata.conversationId}` : null;

const NotificationsMenu = () => {
  const navigate = useNavigate();
  const toWorkspace = useWorkspacePath();
  const now = useNow();
  const live = useSocketConnected();
  const [opened, { close, toggle }] = useDisclosure(false);
  const refetchInterval = live ? false : POLL_MS;

  const { data: unread = 0 } = useGetUnreadNotificationsCountQuery({
    refetchInterval,
  });
  const { data: page, isLoading } = useGetNotificationsQuery(PAGE, {
    enabled: opened,
    refetchInterval: opened && refetchInterval,
  });
  const readOne = useReadNotificationMutation();
  const readAll = useReadAllNotificationsMutation();
  const items = page?.data ?? [];

  const open = (item) => {
    if (!item.readAt) readOne.mutate(item._id);
    const path = pathOf(item);
    if (!path) return;
    navigate(toWorkspace(path));
    close();
  };

  return (
    <Popover
      opened={opened}
      onDismiss={close}
      position="bottom-end"
      width={340}
      offset={8}
    >
      <Popover.Target>
        <Indicator disabled={!unread} size={12} offset={6} withBorder>
          <ActionIcon
            size="lg"
            onClick={toggle}
            aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
          >
            <IconBell size={16} stroke={1.75} />
          </ActionIcon>
        </Indicator>
      </Popover.Target>

      <Popover.Dropdown p={0}>
        <Group justify="space-between" className={classes.header}>
          <Text size="sm" fw={600}>
            Notifications
          </Text>
          <Button
            variant="subtle"
            size="xs"
            disabled={!unread}
            loading={readAll.isPending}
            onClick={() => readAll.mutate()}
          >
            Mark all as read
          </Button>
        </Group>

        {isLoading ? (
          <Center p="lg">
            <Loader size="sm" />
          </Center>
        ) : items.length === 0 ? (
          <Text size="sm" c="dimmed" ta="center" p="lg">
            You're all caught up.
          </Text>
        ) : (
          <ScrollArea.Autosize mah={360}>
            {items.map((item) => (
              <UnstyledButton
                key={item._id}
                className={classes.item}
                data-unread={!item.readAt || undefined}
                onClick={() => open(item)}
              >
                <span className={classes.dot} />
                <div className={classes.body}>
                  <Text size="sm" fw={500} truncate>
                    {item.title}
                  </Text>
                  <Text size="xs" c="dimmed" lineClamp={2}>
                    {item.message}
                  </Text>
                </div>
                <Text size="xs" c="dimmed" className={classes.time}>
                  {formatRelative(item.createdAt, now)}
                </Text>
              </UnstyledButton>
            ))}
          </ScrollArea.Autosize>
        )}
      </Popover.Dropdown>
    </Popover>
  );
};
export default NotificationsMenu;
