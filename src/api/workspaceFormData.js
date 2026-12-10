import { workspaceImagePath } from "../constants/WORKSPACE";
import { downloadUpload } from "../utils/uploadUrl";
import toFormData from "./formData";

/**
 * The multipart body for creating or updating a workspace. `image` is a newly
 * picked file; without one, an existing workspace re-sends its current image.
 * Backend workaround: an update without an image fails (500) and deletes the saved
 * file, so every update carries one.
 */
export const toWorkspaceFormData = async (
  payload,
  { image, workspace } = {},
) => {
  const file =
    image ??
    (workspaceImagePath(workspace)
      ? await downloadUpload(workspace.image)
      : null);

  return toFormData(payload, { image: file });
};
