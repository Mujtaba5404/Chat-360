import { normalizeDomain } from "../utils/validation";

/** Options for a visitor record (`/:slug/visitors`). Visitors are created by the widget. */
const VISITOR = {
  STATUSES: [
    { value: "online", label: "Online" },
    { value: "offline", label: "Offline" },
  ],
};

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

/**
 * A visitor text field, or null. The backend stores "undefined" for browser, device and
 * operatingSystem when it can't read them from the user agent.
 */
export const visitorField = (value) =>
  value == null || value === "" || value === "undefined" || value === "null"
    ? null
    : value;

/**
 * Name ("ali raza" is stored lowercase, so it's shown as "Ali Raza"), else the anonymous
 * id the widget assigned ("anon_WMYI60Sfm8G0NjePHn1rTg").
 */
export const visitorName = (visitor) => {
  const title = visitorField(visitor?.title);
  if (title) return title.replace(/(^|\s)(\p{Ll})/gu, (match) => match.toUpperCase());
  return visitorField(visitor?.anonymousId) ?? visitor?._id ?? "Visitor";
};

export const visitorStatus = (visitor) =>
  visitor?.isOnline ? "online" : "offline";

/** The website's domain ("makeaboxes.com"); `website` is populated on reads. */
export const visitorWebsite = (visitor) => {
  const domain = visitor?.website?.domain;
  return domain ? normalizeDomain(domain) : (visitor?.website?.title ?? null);
};

/** "PK" → "Pakistan"; anything Intl doesn't know is shown as sent. */
export const countryName = (code) => {
  const value = visitorField(code);
  if (!value) return null;
  try {
    return regionNames.of(value.toUpperCase()) ?? value;
  } catch {
    return value;
  }
};

/** A full URL → its path ("/pricing"); the host is shown separately. */
export const urlPath = (url) => {
  const value = visitorField(url);
  if (!value) return null;
  try {
    const { pathname, search } = new URL(value);
    return `${pathname}${search}`;
  } catch {
    return value;
  }
};

/** A referrer URL → its host ("google.com"); no referrer means a direct visit. */
export const referrerHost = (url) => {
  const value = visitorField(url);
  if (!value) return "Direct";
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return value;
  }
};

/** "Chrome · Windows 11", skipping what the backend couldn't detect. */
export const visitorSoftware = (visitor) =>
  [visitorField(visitor?.browser), visitorField(visitor?.operatingSystem)]
    .filter(Boolean)
    .join(" · ") || null;

export default VISITOR;
