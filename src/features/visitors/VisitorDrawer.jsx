import { Anchor, Badge, Button, Group, Stack, Text } from "@mantine/core";
import {
  IconBrowser,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconLanguage,
  IconLink,
  IconMail,
  IconMessage,
  IconMessagePlus,
  IconPhone,
  IconPointer,
  IconRepeat,
  IconTrash,
} from "@tabler/icons-react";
import DetailDrawer, { DetailSection } from "../../components/DetailDrawer";
import PropertyList from "../../components/PropertyList";
import StatusBadge from "../../components/StatusBadge";
import UserAvatar from "../../components/UserAvatar";
import {
  countryName,
  referrerHost,
  urlPath,
  visitorField,
  visitorName,
  visitorStatus,
  visitorWebsite,
} from "../../constants/VISITOR";
import useNow from "../../hooks/useNow";
import formatDateTime from "../../utils/formatDateTime";
import formatRelative from "../../utils/formatRelative";

const VisitorDrawer = ({
  visitor,
  onClose,
  onDelete,
  hasConversation,
  canStart,
  starting,
  onStartConversation,
}) => {
  const now = useNow();
  const device = visitorField(visitor?.device);
  const DeviceIcon = /mobile|tablet/i.test(device ?? "")
    ? IconDeviceMobile
    : IconDeviceDesktop;
  const currentPage = visitorField(visitor?.currentPage);
  const referrer = visitorField(visitor?.referrer);
  const location = [countryName(visitor?.country), visitorWebsite(visitor)]
    .filter(Boolean)
    .join(" · ");

  return (
    <DetailDrawer
      opened={Boolean(visitor)}
      onClose={onClose}
      title="Visitor"
      summary={
        visitor && (
          <Group gap="md" wrap="nowrap" align="flex-start">
            <UserAvatar
              name={visitorName(visitor)}
              presence={visitorStatus(visitor)}
              size={44}
            />
            <Stack gap={4} miw={0}>
              <Text fw={600} size="md" truncate>
                {visitorName(visitor)}
              </Text>
              {location && (
                <Text size="xs" c="dimmed" truncate>
                  {location}
                </Text>
              )}
              <Group gap={6} mt={4}>
                <StatusBadge status={visitorStatus(visitor)} />
                <Badge variant="default">
                  {visitor.isIdentified ? "Identified" : "Anonymous"}
                </Badge>
              </Group>
            </Stack>
          </Group>
        )
      }
      footer={
        visitor && (
          <>
            <Button
              variant="subtle"
              color="red"
              mr="auto"
              leftSection={<IconTrash size={14} />}
              onClick={() => onDelete(visitor)}
            >
              Delete visitor
            </Button>
            <Button
              leftSection={
                hasConversation ? (
                  <IconMessage size={14} />
                ) : (
                  <IconMessagePlus size={14} />
                )
              }
              disabled={!hasConversation && !canStart}
              loading={starting}
              onClick={() => onStartConversation(visitor)}
            >
              {hasConversation ? "Open conversation" : "Start conversation"}
            </Button>
          </>
        )
      }
    >
      {visitor && (
        <>
          <DetailSection title="Contact">
            <PropertyList
              items={[
                {
                  label: "Email",
                  icon: IconMail,
                  value: visitorField(visitor.email),
                },
                {
                  label: "Phone",
                  icon: IconPhone,
                  value: visitorField(visitor.phone),
                },
              ]}
            />
          </DetailSection>

          <DetailSection title="Session">
            <PropertyList
              items={[
                {
                  label: visitor.isOnline ? "Current page" : "Last page",
                  icon: IconPointer,
                  value: currentPage && (
                    <Anchor
                      href={currentPage}
                      target="_blank"
                      rel="noreferrer"
                      size="sm"
                    >
                      {urlPath(currentPage)}
                    </Anchor>
                  ),
                },
                {
                  label: "Referrer",
                  icon: IconLink,
                  value: referrer ? (
                    <Anchor
                      href={referrer}
                      target="_blank"
                      rel="noreferrer"
                      size="sm"
                    >
                      {referrerHost(referrer)}
                    </Anchor>
                  ) : (
                    "Direct"
                  ),
                },
                {
                  label: "Language",
                  icon: IconLanguage,
                  value: visitorField(visitor.language),
                },
                {
                  label: "Sessions",
                  icon: IconRepeat,
                  value: String(visitor.sessionCount ?? 1),
                },
              ]}
            />
          </DetailSection>

          <DetailSection title="Device">
            <PropertyList
              items={[
                {
                  label: "Browser",
                  icon: IconBrowser,
                  value: visitorField(visitor.browser),
                },
                {
                  label: "OS",
                  icon: DeviceIcon,
                  value: [visitorField(visitor.operatingSystem), device]
                    .filter(Boolean)
                    .join(" · "),
                },
              ]}
            />
          </DetailSection>

          <DetailSection title="History">
            <PropertyList
              items={[
                {
                  label: "First seen",
                  value: formatDateTime(visitor.firstSeenAt),
                },
                {
                  label: "Last seen",
                  value: visitor.isOnline
                    ? "Now"
                    : formatRelative(visitor.lastSeenAt, now),
                },
                {
                  label: "Last active",
                  value: formatRelative(visitor.lastActiveAt, now),
                },
              ]}
            />
          </DetailSection>
        </>
      )}
    </DetailDrawer>
  );
};

export default VisitorDrawer;
