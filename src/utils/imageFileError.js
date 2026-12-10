import formatBytes from "./formatBytes";

// The image uploads the backend accepts (workspace image, widget logos).
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

/** Why a picked image file can't be uploaded, or null. */
const imageFileError = (file) => {
  if (!file) return null;
  if (!IMAGE_TYPES.includes(file.type)) return "Use a PNG, JPG, WebP or GIF image";
  return file.size > IMAGE_MAX_BYTES
    ? `Use an image up to ${formatBytes(IMAGE_MAX_BYTES)}`
    : null;
};

export default imageFileError;
