import { upperFirst } from "@mantine/hooks";
import { semantic } from "./TOKENS";

/** Invitation statuses, as the backend stores them. */
export const INVITATION_STATUS = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  REVOKED: "revoked",
  EXPIRED: "expired",
};

const STATUS_META = {
  [INVITATION_STATUS.PENDING]: { label: "Pending", color: semantic.warning },
  [INVITATION_STATUS.ACCEPTED]: { label: "Accepted", color: semantic.success },
  [INVITATION_STATUS.REVOKED]: { label: "Revoked", color: semantic.danger },
  [INVITATION_STATUS.EXPIRED]: { label: "Expired", color: semantic.neutral },
};

/** Options and defaults for a workspace invitation (`/:slug/invitations`). */
const INVITATION = {
  DEFAULT_ROLE: "agent",
  STATUSES: [
    { value: "all", label: "All" },
    ...Object.values(INVITATION_STATUS).map((value) => ({
      value,
      label: STATUS_META[value].label,
    })),
  ],
  MAX_EMAILS: 20,
  // How long a new or renewed link stays valid; the backend also uses 5 days.
  VALIDITY_DAYS: 5,
  // "Link expires" choices when editing an invitation.
  EXPIRY_DAYS: [1, 3, 5, 7, 14, 30],
};

/**
 * The status to show. The backend may keep an unanswered invitation "pending" past
 * its `expiresAt`, so that case is shown as expired.
 */
export const invitationStatus = (invitation, now = Date.now()) =>
  invitation.status === INVITATION_STATUS.PENDING &&
  invitation.expiresAt &&
  new Date(invitation.expiresAt).getTime() <= now
    ? INVITATION_STATUS.EXPIRED
    : invitation.status;

export const invitationStatusMeta = (status) =>
  STATUS_META[status] ?? {
    label: status ? upperFirst(status) : "Unknown",
    color: semantic.neutral,
  };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Time left before a pending invitation expires: "4 days", "5h", "12m". */
export const timeLeft = (expiresAt, now = Date.now()) => {
  const left = new Date(expiresAt).getTime() - now;
  if (left >= 2 * DAY) return `${Math.floor(left / DAY)} days`;
  if (left >= HOUR) return `${Math.floor(left / HOUR)}h`;
  return `${Math.max(1, Math.ceil(left / 60_000))}m`;
};

/** Less than a day to answer: shown as a warning. */
export const isExpiringSoon = (expiresAt, now = Date.now()) =>
  new Date(expiresAt).getTime() - now < DAY;

/** The `expiresAt` to send for a link that should last `days` from now. */
export const expiryFromNow = (days, now = Date.now()) =>
  new Date(now + days * DAY).toISOString();

export default INVITATION;
