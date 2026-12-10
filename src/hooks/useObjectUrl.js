import { useEffect, useMemo } from "react";

/** A temporary URL for a picked File (null without one), revoked when it changes. */
const useObjectUrl = (file) => {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);
  return url;
};

export default useObjectUrl;
