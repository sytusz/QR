// DOM rendering helpers using textContent and attribute updates only.

export function getElements() {
  return {
    form: document.getElementById("qr-form"),
    typeTabs: document.getElementById("type-tabs"),
    panels: Array.from(document.querySelectorAll(".type-panel")),
    swatches: Array.from(document.querySelectorAll(".swatch-btn")),
    wifiAuth: document.getElementById("input-wifi-auth"),
    wifiPasswordGroup: document.getElementById("wifi-password-group"),
    logoMode: document.getElementById("select-logo-mode"),
    logoUploadGroup: document.getElementById("logo-upload-group"),
    openLogoModalBtn: document.getElementById("btn-open-logo-modal"),
    logoModalBackdrop: document.getElementById("logo-modal-backdrop"),
    logoModal: document.getElementById("logo-modal"),
    logoCloseBtn: document.getElementById("logo-btn-close"),
    logoDropzone: document.getElementById("logo-dropzone"),
    logoFileStatus: document.getElementById("logo-file-status"),
    fillColor: document.getElementById("input-fill-color"),
    fillHex: document.getElementById("input-fill-hex"),
    backColor: document.getElementById("input-back-color"),
    backHex: document.getElementById("input-back-hex"),
    generateBtn: document.getElementById("btn-generate"),
    toast: document.getElementById("app-toast"),
    previewImage: document.getElementById("preview-image"),
    previewPlaceholder: document.getElementById("preview-placeholder"),
    previewMeta: document.getElementById("preview-meta"),
    downloadBtn: document.getElementById("btn-download"),
  };
}

export function renderActiveTab(els, activeType) {
  for (const panel of els.panels) {
    const visible = panel.dataset.panel === activeType;
    panel.hidden = !visible;
    panel.classList.toggle("hidden", !visible);
  }
}

export function renderWifiAuthVisibility(els) {
  const isOpen = els.wifiAuth.value === "nopass";
  els.wifiPasswordGroup.hidden = isOpen;
  els.wifiPasswordGroup.classList.toggle("hidden", isOpen);
}

export function renderLogoMode(els) {
  const showUpload = els.logoMode.value === "custom";
  els.logoUploadGroup.hidden = !showUpload;
  els.logoUploadGroup.classList.toggle("hidden", !showUpload);
}

export function showToast(els, message) {
  if (!message || !els.toast || typeof els.toast.show !== "function") {
    return;
  }
  els.toast.show(message);
}

export function setLoading(els, loading) {
  els.generateBtn.disabled = loading;
  els.generateBtn.textContent = loading ? "جارٍ الإنشاء..." : "إنشاء رمز QR";
}

export function renderPreview(els, previewUrl, filename, dimensions) {
  els.previewImage.src = previewUrl;
  els.previewImage.hidden = false;
  els.previewImage.classList.remove("hidden");
  els.previewPlaceholder.hidden = true;
  els.previewPlaceholder.classList.add("hidden");

  els.previewMeta.textContent = dimensions ? `${filename} (${dimensions} px)` : filename;
  els.downloadBtn.disabled = false;
}
