import { Route } from "react-router";
import AcceptInvitation from "../features/invitations/AcceptInvitation";
import InvitationsPage from "../pages/InvitationsPage";

export const invitationRoutes = (
  <Route path="invitations" element={<InvitationsPage />} />
);

// The link in the invitation email. It sits outside the workspace guard because the
// invitee isn't a member of the workspace yet.
export const acceptInvitationRoute = (
  <Route
    path=":workspaceId/invitations/accept"
    element={<AcceptInvitation />}
  />
);
