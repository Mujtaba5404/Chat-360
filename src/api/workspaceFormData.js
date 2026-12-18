import { workspaceImagePath } from "../constants/WORKSPACE";
import { downloadUpload } from "../utils/uploadUrl";
import toFormData from "./formData";

/**
 * The multipart body for creating or updating a workspace. `image` is a newly
 * picked file, sent as the `avatar` field (any other file field is rejected with a
 * 500, "Unexpected field"); without one, an existing workspace re-sends its current avatar.
 * Backend workaround: once a workspace has an avatar, an update without one fails (500)
 * and deletes the saved file, so every update carries one.
 */
export const toWorkspaceFormData = async (
  payload,
  { image, workspace } = {},
) => {
  const file =
    image ??
    (workspaceImagePath(workspace)
      ? await downloadUpload(workspace.avatar)
      : null);

  return toFormData(payload, { avatar: file });
};
