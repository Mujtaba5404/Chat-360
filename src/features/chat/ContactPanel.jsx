import {
  Accordion,
  ActionIcon,
  Anchor,
  Badge,
  Group,
  Select,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import {
  IconBrowser,
  IconClock,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconLanguage,
  IconLink,
  IconMail,
  IconMapPin,
  IconPhone,
  IconPointer,
  IconX,
} from "@tabler/icons-react";
import CopyAction from "../../components/CopyAction";
import PropertyList from "../../components/PropertyList";
import StatusBadge from "../../components/StatusBadge";
import UserAvatar from "../../components/UserAvatar";
import useNow from "../../hooks/useNow";
import formatListTime from "../../utils/formatListTime";
import pluralize from "../../utils/pluralize";
import { PRIORITY_OPTIONS } from "../../constants/STATUS";
import { countryName, referrerHost } from "../../constants/VISITOR";
import { useUpdateConversationMutation } from "../../api/conversation";
import classes from "./ContactPanel.module.css";

const MOBILE = /mobile|tablet|phone/i;

/** A page URL as a link, or null so PropertyList shows its placeholder. */
const pageLink = (url) =>
  url ? (
    <Anchor href={url} target="_blank" rel="noopener noreferrer" size="sm" truncate>
      {url}
    </Anchor>
  ) : null;

/** Right-hand visitor context: conversation settings, contact, device and history. */
const ContactPanel = ({
  conversation,
  contact,
  history,
  agents,
  onOpenConversation,
  onClose,
}) => {
  const now = useNow();
  const updateMutation = useUpdateConversationMutation();
  const DeviceIcon = MOBILE.test(contact.device ?? "")
    ? IconDeviceMobile
    : IconDeviceDesktop;

  const update = (payload) =>
    updateMutation.mutate({ id: conversation.id, ...payload });

  return (
    <div className={classes.root}>
      <div className={classes.header}>
        <Text fw={600} size="sm">
          Visitor details
        </Text>
        <ActionIcon onClick={onClose} aria-label="Close details">
          <IconX size={16} />
        </ActionIcon>
      </div>

      <div className={classes.scroll}>
        <div className={classes.profile}>
          <UserAvatar
            name={contact.name}
            presence={contact.online ? "online" : "offline"}
            size={44}
          />
          <div style={{ minWidth: 0 }}>
            <Text fw={600} truncate>
              {contact.name}
            </Text>
            <Text size="xs" c="dimmed" truncate>
              {conversation.website ?? "Unknown website"}
            </Text>
            <Group gap={6} mt={6}>
              <StatusBadge status={contact.online ? "online" : "offline"} />
              <Badge variant="light" color={contact.email ? "teal" : "gray"}>
                {contact.email ? "Identified" : "Anonymous"}
              </Badge>
            </Group>
          </div>
        </div>

        <Accordion
          multiple
          defaultValue={["conversation", "contact", "device", "history"]}
          classNames={{
            item: classes.item,
            control: classes.control,
            content: classes.content,
            label: classes.label,
          }}
        >
          <Accordion.Item value="conversation">
            <Accordion.Control>Conversation</Accordion.Control>
            <Accordion.Panel>
              <Stack gap="sm">
                <Select
                  label="Assignee"
                  placeholder="Unassigned"
                  data={agents.map((agent) => ({
                    value: agent.id,
                    label: agent.name,
                  }))}
                  value={conversation.assigneeId}
                  // Clearing the field unassigns the conversation.
                  onChange={(agentId) =>
                    agentId !== conversation.assigneeId &&
                    update(
                      agentId
                        ? {
                            assignedTo: agentId,
                            assignedAt: new Date().toISOString(),
                          }
                        : { assignedTo: null },
                    )
                  }
                  allowDeselect={false}
                  clearable
                  searchable
                  disabled={updateMutation.isPending}
                  size="xs"
                />
                <Select
                  label="Priority"
                  data={PRIORITY_OPTIONS}
                  value={conversation.priority}
                  onChange={(priority) =>
                    priority &&
                    priority !== conversation.priority &&
                    update({ priority })
                  }
                  allowDeselect={false}
                  disabled={updateMutation.isPending}
                  size="xs"
                />
                <PropertyList
                  items={[
                    { label: "Subject", value: conversation.subject },
                    {
                      label: "Started on",
                      value: pageLink(conversation.startedPage),
                    },
                    {
                      label: "Messages",
                      value: String(conversation.messageCount),
                    },
                    {
                      label: "Tags",
                      value: conversation.tags.length
                        ? conversation.tags
                            .map((tag) => `#${tag.title ?? tag}`)
                            .join("  ")
                        : null,
                    },
                  ]}
                />
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="contact">
            <Accordion.Control>Contact</Accordion.Control>
            <Accordion.Panel>
              <PropertyList
                items={[
                  {
                    label: "Email",
                    icon: IconMail,
                    value: contact.email && (
                      <Group gap={2} wrap="nowrap">
                        <Text size="sm" truncate>
                          {contact.email}
                        </Text>
                        <CopyAction value={contact.email} label="Copy email" />
                      </Group>
                    ),
                  },
                  { label: "Phone", icon: IconPhone, value: contact.phone },
                  {
                    label: "Location",
                    icon: IconMapPin,
                    value: countryName(contact.country),
                  },
                  {
                    label: "Language",
                    icon: IconLanguage,
                    value: contact.language,
                  },
                ]}
              />
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="device">
            <Accordion.Control>Session & device</Accordion.Control>
            <Accordion.Panel>
              <PropertyList
                items={[
                  {
                    label: contact.online ? "Current page" : "Last page",
                    icon: IconPointer,
                    value: pageLink(contact.currentPage),
                  },
                  {
                    label: "Referrer",
                    icon: IconLink,
                    value: referrerHost(contact.referrer),
                  },
                  {
                    label: "Browser",
                    icon: IconBrowser,
                    value: contact.browser,
                  },
                  {
                    label: "OS",
                    icon: DeviceIcon,
                    value:
                      [contact.os, contact.device].filter(Boolean).join(" · ") ||
                      null,
                  },
                  {
                    label: "Sessions",
                    icon: IconClock,
                    value:
                      contact.sessionCount != null
                        ? pluralize(contact.sessionCount, "session")
                        : null,
                  },
                ]}
              />
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="history">
            <Accordion.Control>
              Previous conversations ({history.length})
            </Accordion.Control>
            <Accordion.Panel>
              {history.length ? (
                <Stack gap={4}>
                  {history.map((item) => (
                    <UnstyledButton
                      key={item.id}
                      className={classes.history}
                      onClick={() => onOpenConversation(item.id)}
                    >
                      <Group justify="space-between" wrap="nowrap" gap="xs">
                        <StatusBadge status={item.status} size="xs" />
                        <Text size="xs" c="dimmed">
                          {formatListTime(item.lastActivityAt, now)}
                        </Text>
                      </Group>
                      <Text size="xs" lineClamp={2} mt={4}>
                        {item.last?.body ||
                          item.subject ||
                          pluralize(item.messageCount, "message")}
                      </Text>
                    </UnstyledButton>
                  ))}
                </Stack>
              ) : (
                <Text size="xs" c="dimmed">
                  This is their first conversation.
                </Text>
              )}
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </div>
    </div>
  );
};

export default ContactPanel;
