import { useLocalStorage } from "@mantine/hooks";
import { useParams } from "react-router";
import { useUpdateAdminWorkspaceMutation } from "src/api/admin";
import {
  useGetWorkspaceQuery,
  useUpdateWorkspaceMutation,
} from "src/api/workspace";
import { toWorkspacePayload, toWorkspaceValues } from "src/constants/WORKSPACE";
import { findUserWorkspace, isSuperAdmin } from "./userWorkspaces";

/**
 * The workspace in the URL, whether the signed-in user may change it, and `save(values)`.
 * A super admin edits any workspace through the admin API; a workspace user edits only
 * the workspace they are in, through PATCH /:slug, and needs the Workspace:UPDATE permission.
 */
const useWorkspaceRecord = () => {
  const { workspaceId } = useParams();
  const [auth] = useLocalStorage({
    key: "auth",
    getInitialValueInEffect: false,
  });
  const { data: workspace, isLoading } = useGetWorkspaceQuery(workspaceId);
  const updateMutation = useUpdateWorkspaceMutation(workspaceId);
  const adminUpdateMutation = useUpdateAdminWorkspaceMutation();

  const superAdmin = isSuperAdmin(auth);
  // Permissions come per workspace in the login response.
  const canUpdate =
    superAdmin ||
    Boolean(
      findUserWorkspace(auth, workspaceId)?.permissions?.includes(
        "Workspace:UPDATE",
      ),
    );

  // `values` may be a subset (one settings section); the rest keeps its current value.
  // `values.image` is a newly picked file, if any.
  const save = ({ image = null, ...values }) => {
    const payload = toWorkspacePayload(
      { ...toWorkspaceValues(workspace), ...values },
      workspace,
    );
    const variables = { payload, image, workspace };

    return superAdmin
      ? adminUpdateMutation.mutateAsync(variables)
      : updateMutation.mutateAsync(variables);
  };

  return { workspace, isLoading, canUpdate, save };
};

export default useWorkspaceRecord;
