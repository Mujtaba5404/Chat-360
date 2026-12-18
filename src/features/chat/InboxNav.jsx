import { UnstyledButton } from "@mantine/core";
import { INBOX_VIEWS, STATUS_VIEWS } from "./inbox";
import classes from "./InboxNav.module.css";

const NavButton = ({ active, onClick, icon, label, count }) => {
  return (
    <UnstyledButton
      className={classes.item}
      data-active={active || undefined}
      aria-pressed={active}
      onClick={onClick}
    >
      {icon}
      <span className={classes.label}>{label}</span>
      {count > 0 && <span className={classes.count}>{count}</span>}
    </UnstyledButton>
  );
};

/** Panel 1: inbox views and status filters. */
const InboxNav = ({
  inbox,
  status,
  inboxCounts,
  statusCounts,
  onInboxChange,
  onStatusChange,
}) => {
  return (
    <nav className={classes.root} aria-label="Inboxes">
      <div className={classes.title}>Inbox</div>
      {INBOX_VIEWS.map(({ id, label, icon: Icon }) => (
        <NavButton
          key={id}
          label={label}
          icon={<Icon size={16} stroke={1.75} />}
          count={inboxCounts[id]}
          active={inbox === id}
          onClick={() => onInboxChange(id)}
        />
      ))}

      <div className={classes.heading}>Status</div>
      {STATUS_VIEWS.map(({ id, label, icon: Icon }) => (
        <NavButton
          key={id}
          label={label}
          icon={<Icon size={16} stroke={1.75} />}
          count={id === "resolved" ? 0 : statusCounts[id]}
          active={status === id}
          onClick={() => onStatusChange(id)}
        />
      ))}
    </nav>
  );
};

export default InboxNav;
