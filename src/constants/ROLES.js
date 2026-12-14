const ROLES = [
  {
    value: "owner",
    label: "Owner",
    description: "Full control, including billing and deleting the workspace.",
  },
  {
    value: "admin",
    label: "Admin",
    description: "Manages settings, widgets and the team.",
  },
  {
    value: "supervisor",
    label: "Supervisor",
    description: "Oversees agents and every conversation.",
  },
  {
    value: "agent",
    label: "Agent",
    description: "Answers the conversations assigned to them.",
  },
  {
    value: "viewer",
    label: "Viewer",
    description: "Can read conversations but not reply.",
  },
];

// A workspace has one owner, so people are invited or moved to every other role.
export const ASSIGNABLE_ROLES = ROLES.filter((role) => role.value !== "owner");

export const roleLabel = (role) =>
  ROLES.find((option) => option.value === role)?.label ?? role;

export default ROLES;
