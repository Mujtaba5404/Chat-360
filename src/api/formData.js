// Bracket keys, as the backend reads them: settings[color], settings[faqs][0].
const append = (formData, key, value) => {
  if (value === undefined || value === null) return;
  if (Array.isArray(value))
    value.forEach((item, index) => append(formData, `${key}[${index}]`, item));
  else if (typeof value === "object" && !(value instanceof Blob))
    Object.entries(value).forEach(([name, item]) =>
      append(formData, `${key}[${name}]`, item),
    );
  else formData.append(key, value);
};

/**
 * A multipart body: `payload` as bracket-keyed fields, then each picked file under its
 * field name. Null values and files are left out.
 */
const toFormData = (payload, files = {}) => {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) =>
    append(formData, key, value),
  );
  Object.entries(files).forEach(([key, file]) => {
    if (file) formData.append(key, file);
  });
  return formData;
};

export default toFormData;
