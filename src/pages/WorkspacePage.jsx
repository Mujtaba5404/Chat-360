import {
  IconBell,
  IconClock,
  IconLanguage,
  IconSettings,
  IconShieldLock,
  IconUsersGroup,
} from "@tabler/icons-react";
import { NavLink, Navigate, useParams } from "react-router";
import Page from "../components/Page";
import useWorkspacePath from "../hooks/useWorkspacePath";
import BusinessHoursSettings from "../features/workspace/BusinessHoursSettings";
import GeneralSettings from "../features/workspace/GeneralSettings";
import LocalizationSettings from "../features/workspace/LocalizationSettings";
import NotificationSettings from "../features/workspace/NotificationSettings";
import MembersSettings from "../features/workspace/MembersSettings";
import SecuritySettings from "../features/workspace/SecuritySettings";
import classes from "./WorkspacePage.module.css";

const SECTIONS = [
  {
    id: "general",
    label: "General",
    icon: IconSettings,
    Component: GeneralSettings,
  },
  {
    id: "members",
    label: "Members",
    icon: IconUsersGroup,
    Component: MembersSettings,
  },
  {
    id: "business-hours",
    label: "Business hours",
    icon: IconClock,
    Component: BusinessHoursSettings,
  },
  {
    id: "localization",
    label: "Localization",
    icon: IconLanguage,
    Component: LocalizationSettings,
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: IconBell,
    Component: NotificationSettings,
  },
  {
    id: "security",
    label: "Security",
    icon: IconShieldLock,
    Component: SecuritySettings,
  },
];

const WorkspacePage = () => {
  const { section: sectionId } = useParams();
  const toWorkspace = useWorkspacePath();
  const section = SECTIONS.find((s) => s.id === sectionId);
  if (!section)
    return <Navigate to={toWorkspace("/workspace/general")} replace />;

  const { Component } = section;

  return (
    <Page
      title="Workspace settings"
      description="Manage your workspace, team structure and policies."
      width="narrow"
    >
      <div className={classes.layout}>
        <nav className={classes.nav} aria-label="Workspace settings">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <NavLink
              key={id}
              to={toWorkspace(`/workspace/${id}`)}
              className={classes.link}
            >
              <Icon size={16} stroke={1.75} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className={classes.content}>
          {/* key resets section forms when switching sections */}
          <Component key={section.id} />
        </div>
      </div>
    </Page>
  );
};

export default WorkspacePage;
