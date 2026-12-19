// Single source of truth for the QR Studio UI state.

export const state = {
  activeType: "url",
  hasDefaultLogo: false,
  customLogoData: "",
  previewUrl: null,
  filename: "qr_code.png",
  dimensions: "",
};

export function setActiveType(type) {
  state.activeType = type;
}

export function setCustomLogo(dataUrl) {
  state.customLogoData = dataUrl;
}

export function setPreviewResult(blob, filename, dimensions) {
  if (state.previewUrl) {
    URL.revokeObjectURL(state.previewUrl);
  }
  state.previewUrl = URL.createObjectURL(blob);
  state.filename = filename || "qr_code.png";
  state.dimensions = dimensions || "";
}
