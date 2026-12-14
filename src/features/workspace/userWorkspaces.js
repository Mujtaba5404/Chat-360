import PLATFORM_ROLES from "src/constants/PLATFORM_ROLES";
import { ADMIN_HOME_PATH, HOME_PATH } from "src/layouts/navigation";

// The login response carries the account's platform role in `role`:
// "super_admin" for the platform console, "user" for everyone else.
export const isSuperAdmin = (auth) => auth?.role === PLATFORM_ROLES.SUPER_ADMIN;

// A user's login response lists every workspace they can open:
// workspaces: [{ slug, title, color, avatar, role, permissions, status }].
// A super admin's has none; they reach every workspace from the admin console.
export const userWorkspaces = (auth) =>
  (Array.isArray(auth?.workspaces) ? auth.workspaces : []).filter(
    (workspace) =>
      workspace?.slug && (!workspace.status || workspace.status === "active"),
  );

export const findUserWorkspace = (auth, slug) =>
  slug
    ? (userWorkspaces(auth).find((workspace) => workspace.slug === slug) ??
      null)
    : null;

// Whether the signed-in user may do `permission` ("Membership:UPDATE") in a workspace.
// Permissions come per workspace in the login response; a super admin may do anything.
export const hasWorkspacePermission = (auth, slug, permission) =>
  isSuperAdmin(auth) ||
  Boolean(findUserWorkspace(auth, slug)?.permissions?.includes(permission));

// The workspace a user opens by default: the first one in the login response.
export const defaultWorkspace = (auth) => userWorkspaces(auth)[0] ?? null;

// Where to land after signing in: a super admin goes to the admin console, a user
// straight into their first workspace. A user with none lands on "/", where
// Authenticated explains that no workspace came back.
export const homePathFor = (auth) => {
  if (isSuperAdmin(auth)) return ADMIN_HOME_PATH;

  const workspace = defaultWorkspace(auth);

  return workspace ? `/${workspace.slug}${HOME_PATH}` : "/";
};
