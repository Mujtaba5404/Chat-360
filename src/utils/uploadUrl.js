import { SERVER_URL } from "../constants/SERVER_URL";

/**
 * Where an uploaded file is served. The backend returns file records with their path
 * on disk ("public\uploads\widget\x.png") and serves them under the same path.
 */
export const uploadPath = (file) => {
  const path = file?.filePath;
  return path ? path.replace(/\\/g, "/").replace(/^\/+/, "") : null;
};

const uploadUrl = (file) => {
  const path = uploadPath(file);
  return path ? `${SERVER_URL}${path}` : null;
};

/** Downloads an uploaded file record back into a File, so it can be sent again. */
export const downloadUpload = async (file) => {
  const response = await fetch(uploadUrl(file));
  if (!response.ok) throw new Error(`couldn't download ${file.originalName}`);
  const blob = await response.blob();
  return new File([blob], file.originalName || "image", {
    type: file.mimeType || blob.type,
  });
};

export default uploadUrl;
