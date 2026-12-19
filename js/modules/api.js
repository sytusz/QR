// Static-compatible QR generation interface (works on GitHub Pages and locally).

import { buildQrPayload } from "./payloads.js";
import { renderQrToBlob } from "./qrCanvas.js";

export async function fetchConfig() {
  try {
    const response = await fetch("./logo.png", { method: "GET" });
    return { hasDefaultLogo: response.ok };
  } catch {
    return { hasDefaultLogo: false };
  }
}

export async function requestQrPng(payload) {
  const { data, filename } = buildQrPayload(payload);
  const { blob, dimensions } = await renderQrToBlob(data, payload);
  return { blob, filename, dimensions };
}
