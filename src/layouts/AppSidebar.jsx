import { Menu, Skeleton, Text, UnstyledButton } from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import {
  IconCheck,
  IconSelector,
  IconSettings,
  IconUserPlus,
} from "@tabler/icons-react";
import { Link, useNavigate, useParams } from "react-router";
import { useGetAllAdminWorkspacesQuery } from "../api/admin";
import { useGetAllConversationsQuery } from "../api/conversation";
import { useCurrentUser } from "../api/user";
import { useGetAllVisitorsQuery } from "../api/visitor";
import { useGetWorkspaceQuery } from "../api/workspace";
import { countUnread } from "../features/chat/inbox";
import { useSocketConnected } from "../libs/socket";
import Logo from "../components/Logo";
import UserAvatar from "../components/UserAvatar";
import UserMenu from "../components/UserMenu";
import WorkspaceAvatar from "../components/WorkspaceAvatar";
import { roleLabel } from "../constants/ROLES";
import {
  findUserWorkspace,
  isSuperAdmin,
  userWorkspaces,
} from "../features/workspace/userWorkspaces";
import { STATUS_META } from "../constants/STATUS";
import useWorkspacePath from "../hooks/useWorkspacePath";
import AppSidebarLink from "./AppSidebarLink";
import {
  ADMIN_EXIT_SECTION,
  ADMIN_HOME_PATH,
  ADMIN_NAV_SECTIONS,
  HOME_PATH,
  NAV_SECTIONS,
  visibleNavSections,
} from "./navigation";
import classes from "./AppSidebar.module.css";

const useAuth = () =>
  useLocalStorage({ key: "auth", getInitialValueInEffect: false })[0];

const WorkspaceSwitcher = ({ collapsed, onNavigate }) => {
  const auth = useAuth();
  const navigate = useNavigate();
  const toWorkspace = useWorkspacePath();
  const { workspaceId } = useParams();
  const superAdmin = isSuperAdmin(auth);
  const membership = findUserWorkspace(auth, workspaceId);
  const { data: fetched } = useGetWorkspaceQuery(workspaceId);
  // A user's login already carries the title and color, so show those while it loads.
  const workspace = fetched ?? membership;
  // A super admin can open every workspace; a user the ones their login listed.
  const { data: allWorkspaces = [] } = useGetAllAdminWorkspacesQuery({
    enabled: superAdmin,
  });
  const workspaces = superAdmin ? allWorkspaces : userWorkspaces(auth);

  const go = (path) => {
    navigate(path);
    onNavigate?.();
  };

  return (
    <Menu position="bottom-start" width={232}>
      <Menu.Target>
        <UnstyledButton
          className={classes.workspace}
          aria-label="Switch workspace"
        >
          {workspace ? (
            <WorkspaceAvatar workspace={workspace} size={24} />
          ) : (
            <Logo />
          )}
          {!collapsed && (
            <>
              <div className={classes.workspaceText}>
                {workspace ? (
                  <Text size="sm" fw={600} tt="capitalize" truncate>
                    {workspace.title}
                  </Text>
                ) : (
                  <Skeleton h={12} w={110} my={4} />
                )}
                <Text size="xs" c="dimmed" truncate>
                  {superAdmin
                    ? "Super admin"
                    : roleLabel(membership?.role?.toLowerCase())}
                </Text>
              </div>
              <IconSelector size={14} className={classes.muted} />
            </>
          )}
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        {(superAdmin || workspaces.length > 1) && (
          <>
            <Menu.Label>Workspaces</Menu.Label>
            {workspaces.map((item) => (
              <Menu.Item
                key={item.slug}
                tt="capitalize"
                leftSection={<WorkspaceAvatar workspace={item} size={18} />}
                onClick={() => go(`/${item.slug}${HOME_PATH}`)}
                rightSection={
                  item.slug === workspaceId && <IconCheck size={14} />
                }
              >
                {item.title}
              </Menu.Item>
            ))}
            <Menu.Divider />
          </>
        )}
        <Menu.Item
          leftSection={<IconSettings size={14} />}
          onClick={() => go(toWorkspace("/workspace"))}
        >
          Workspace settings
        </Menu.Item>
        {superAdmin && (
          <Menu.Item
            leftSection={<IconUserPlus size={14} />}
            onClick={() => go(toWorkspace("/users?edit=new"))}
          >
            Invite teammates
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
};

// The admin console has no workspace — it shows the brand instead of the switcher.
const AdminBrand = ({ collapsed, onNavigate }) => (
  <UnstyledButton
    component={Link}
    to={ADMIN_HOME_PATH}
    className={classes.workspace}
    onClick={onNavigate}
    aria-label="Admin console"
  >
    <Logo />
    {!collapsed && (
      <div className={classes.workspaceText}>
        <Text size="sm" fw={600} truncate>
          Chat Model
        </Text>
        <Text size="xs" c="dimmed" truncate>
          Admin console
        </Text>
      </div>
    )}
  </UnstyledButton>
);

// Admin console (no workspace in the URL) shows the admin nav. Inside a workspace it
// shows the workspace nav, plus a way back for a super admin.
const useNavSections = () => {
  const auth = useAuth();
  const { workspaceId } = useParams();

  if (!workspaceId) return ADMIN_NAV_SECTIONS;

  const superAdmin = isSuperAdmin(auth);
  const sections = visibleNavSections(NAV_SECTIONS, superAdmin, {
    sidebar: true,
  });

  return superAdmin ? [ADMIN_EXIT_SECTION, ...sections] : sections;
};

const AppSidebar = ({ collapsed = false, onNavigate }) => {
  const { workspaceId } = useParams();
  const user = useCurrentUser();
  const sections = useNavSections();
  const { data: visitors } = useGetAllVisitorsQuery({
    enabled: Boolean(workspaceId),
  });
  const live = useSocketConnected();
  const { data: conversations } = useGetAllConversationsQuery({
    enabled: Boolean(workspaceId),
    refetchInterval: live ? false : 10_000,
  });
  const badges = {
    unread: countUnread(conversations),
    // All visitors; how many are online is shown on the Visitors page.
    visitors: visitors?.length ?? 0,
  };

  return (
    <div className={classes.root} data-collapsed={collapsed || undefined}>
      {workspaceId ? (
        <WorkspaceSwitcher collapsed={collapsed} onNavigate={onNavigate} />
      ) : (
        <AdminBrand collapsed={collapsed} onNavigate={onNavigate} />
      )}

      <nav className={classes.nav}>
        {sections.map((section) => (
          <div key={section.label} className={classes.section}>
            {!collapsed && (
              <div className={classes.sectionLabel}>{section.label}</div>
            )}
            {section.links.map((link) => (
              <AppSidebarLink
                key={link.path}
                link={link}
                badge={badges[link.badge]}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ))}
      </nav>

      <div className={classes.footer}>
        <UserMenu position="top-start" onNavigate={onNavigate}>
          <UnstyledButton className={classes.profile} aria-label="Account menu">
            <UserAvatar name={user.name} presence={user.presence} size={28} />
            {!collapsed && (
              <>
                <div className={classes.workspaceText}>
                  <Text size="sm" fw={500} tt="capitalize" truncate>
                    {user.name}
                  </Text>
                  <Text size="xs" c="dimmed" truncate>
                    {STATUS_META[user.presence].label}
                  </Text>
                </div>
                <IconSelector size={14} className={classes.muted} />
              </>
            )}
          </UnstyledButton>
        </UserMenu>
      </div>
    </div>
  );
};

export default AppSidebar;
