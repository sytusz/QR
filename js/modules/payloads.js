// Client-side QR payload validation, URI formatting, and safe filename derivation.

const EMAIL_RE = /^[^\s@?&#,/]+@[^\s@?&#,/]+\.[^\s@?&#,/]+$/;
const CONTROL_RE = /[\x00-\x1f\x7f]/;
const UNSAFE_FILE_RE = /[^A-Za-z0-9._-]+/g;

function escapeWifi(value) {
  return value.replace(/[\\;,:"']/g, (ch) => (ch === "'" ? ch : `\\${ch}`));
}

function cleanVcardField(value) {
  const stripped = String(value || "").trim().replace(CONTROL_RE, "");
  if (stripped.length > 256) {
    throw new Error("النص المدخل أطول من الحد المسموح به.");
  }
  return stripped.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

function sanitizeFilename(stem, fallback = "qr_code") {
  const leaf = String(stem || "").replace(/\\/g, "/").split("/").pop() || "";
  const cleaned = leaf.replace(UNSAFE_FILE_RE, "_").replace(/^[._]+|[._]+$/g, "").slice(0, 80);
  if (!cleaned || cleaned === "." || cleaned === "..") {
    return `${fallback}.png`;
  }
  return `${cleaned}.png`;
}

function validateUrl(raw) {
  const cleaned = String(raw || "").trim();
  if (!cleaned || CONTROL_RE.test(cleaned)) {
    throw new Error("يرجى إدخال الرابط المطلوب.");
  }
  if (cleaned.length > 2048) {
    throw new Error("النص المدخل أطول من الحد المسموح به.");
  }
  let parsed;
  try {
    parsed = new URL(cleaned);
  } catch {
    throw new Error("يرجى إدخال رابط صحيح يبدأ بـ https:// أو http://.");
  }
  if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname) {
    throw new Error("يرجى إدخال رابط صحيح يبدأ بـ https:// أو http://.");
  }
  return { data: cleaned, filename: sanitizeFilename(parsed.hostname, "link_qr") };
}

function buildWifi(payload) {
  const ssid = String(payload.ssid || "");
  const password = String(payload.password || "");
  const auth = String(payload.auth || "WPA").toUpperCase();
  const hidden = Boolean(payload.hidden);

  if (!ssid.trim()) {
    throw new Error("يرجى إدخال اسم الشبكة (SSID).");
  }
  if (ssid.length > 256 || password.length > 256 || CONTROL_RE.test(ssid) || CONTROL_RE.test(password)) {
    throw new Error("تحقق من اسم الشبكة وكلمة المرور.");
  }
  const hiddenPart = hidden ? "H:true;" : "";
  const escSsid = escapeWifi(ssid);
  const data =
    auth === "NOPASS" || !password
      ? `WIFI:T:nopass;S:${escSsid};${hiddenPart};`
      : `WIFI:T:${auth};S:${escSsid};P:${escapeWifi(password)};${hiddenPart};`;
  return { data, filename: sanitizeFilename(ssid, "wifi_qr") };
}

function buildEmail(payload) {
  const email = String(payload.email || "").trim();
  const subject = String(payload.subject || "");
  const body = String(payload.body || "");
  if (!EMAIL_RE.test(email) || CONTROL_RE.test(email)) {
    throw new Error("يرجى إدخال بريد إلكتروني صحيح.");
  }
  const params = [];
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  const data = params.length ? `mailto:${email}?${params.join("&")}` : `mailto:${email}`;
  return { data, filename: sanitizeFilename(email.split("@")[0], "email_qr") };
}

function buildText(payload) {
  const text = String(payload.text || "").trim();
  if (!text) {
    throw new Error("يرجى إدخال النص المطلوب.");
  }
  if (text.length > 2000) {
    throw new Error("النص المدخل أطول من الحد المسموح به.");
  }
  return { data: text, filename: "text_qr.png" };
}

function buildVcard(payload) {
  const name = cleanVcardField(payload.fullName);
  if (!name) {
    throw new Error("يرجى إدخال الاسم الكامل.");
  }
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${name}`];
  if (String(payload.org || "").trim()) lines.push(`ORG:${cleanVcardField(payload.org)}`);
  if (String(payload.phone || "").trim()) lines.push(`TEL:${cleanVcardField(payload.phone)}`);
  const email = String(payload.email || "").trim();
  if (email) {
    if (!EMAIL_RE.test(email) || CONTROL_RE.test(email)) {
      throw new Error("يرجى إدخال بريد إلكتروني صحيح.");
    }
    lines.push(`EMAIL:${email}`);
  }
  const website = String(payload.website || "").trim();
  if (website) {
    lines.push(`URL:${validateUrl(website).data}`);
  }
  lines.push("END:VCARD");
  return { data: lines.join("\n"), filename: sanitizeFilename(payload.fullName, "contact_qr") };
}

export function buildQrPayload(payload) {
  const type = String(payload.type || "url").toLowerCase();
  if (type === "url") return validateUrl(payload.url);
  if (type === "wifi") return buildWifi(payload);
  if (type === "email") return buildEmail(payload);
  if (type === "text") return buildText(payload);
  if (type === "vcard") return buildVcard(payload);
  throw new Error("نوع رمز QR غير مدعوم.");
}
