import { SERVER_URL } from "../constants/SERVER_URL";

/**
 * Where an uploaded file is served. The backend returns file records with their path
 * on disk ("public\uploads\widget\x.png") and serves them under the same path.
 */
export const uploadPath = (file) => {
  const path = file?.filePath;
  return path ? path.replace(/\\/g, "/").replace(/^\/+/, "") : null;
};

// In dev they're proxied same-origin (see vite.config.js): the backend serves them with
// Cross-Origin-Resource-Policy: same-origin, which blocks them on any other origin.
const uploadUrl = (file) => {
  const path = uploadPath(file);
  if (!path) return null;
  return import.meta.env.DEV ? `/${path}` : `${SERVER_URL}${path}`;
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
