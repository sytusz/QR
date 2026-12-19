import { fetchConfig, requestQrPng } from "./modules/api.js";
import { createColorDialog } from "./modules/colorDialog.js";
import { setActiveType, setCustomLogo, setPreviewResult, state } from "./modules/state.js";
import {
  getElements,
  renderActiveTab,
  renderLogoMode,
  renderPreview,
  renderWifiAuthVisibility,
  setLoading,
  showToast,
} from "./modules/ui.js";

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_LOGO_BYTES = 2 * 1024 * 1024;

function readPayloadFromForm(activeType) {
  const base = {
    type: activeType,
    fillColor: document.getElementById("input-fill-color").dataset.color,
    backColor: document.getElementById("input-back-color").dataset.color,
    boxSize: Number(document.getElementById("select-box-size").value),
    border: Number(document.getElementById("input-border").value),
    logoMode: document.getElementById("select-logo-mode").value,
    badgeShape: document.getElementById("select-badge-shape").value,
    logoScale: Number(document.getElementById("input-logo-scale").value) / 100,
    logoData: state.customLogoData,
  };

  if (activeType === "url") {
    return { ...base, url: document.getElementById("input-url").value };
  }
  if (activeType === "wifi") {
    return {
      ...base,
      ssid: document.getElementById("input-wifi-ssid").value,
      password: document.getElementById("input-wifi-password").value,
      auth: document.getElementById("input-wifi-auth").value,
      hidden: document.getElementById("input-wifi-hidden").checked,
    };
  }
  if (activeType === "email") {
    return {
      ...base,
      email: document.getElementById("input-email-to").value,
      subject: document.getElementById("input-email-subject").value,
      body: document.getElementById("input-email-body").value,
    };
  }
  if (activeType === "text") {
    return { ...base, text: document.getElementById("input-text").value };
  }
  return {
    ...base,
    fullName: document.getElementById("input-vcard-name").value,
    org: document.getElementById("input-vcard-org").value,
    phone: document.getElementById("input-vcard-phone").value,
    email: document.getElementById("input-vcard-email").value,
    website: document.getElementById("input-vcard-website").value,
  };
}

function setTriggerColor(triggerBtn, hex) {
  triggerBtn.dataset.color = hex;
  const fill = triggerBtn.querySelector(".color-trigger-fill");
  if (fill) {
    fill.style.background = hex;
  }
}

function wireColorPair(triggerBtn, hexInput, title, colorDialog) {
  triggerBtn.addEventListener("click", () => {
    colorDialog.open(title, triggerBtn.dataset.color, (picked) => {
      setTriggerColor(triggerBtn, picked);
      hexInput.value = picked;
    });
  });
  hexInput.addEventListener("input", () => {
    const val = hexInput.value.trim();
    if (HEX_RE.test(val)) {
      setTriggerColor(triggerBtn, val);
    }
  });
}

function handleLogoUpload(els, file) {
  if (!file) {
    setCustomLogo("");
    els.logoFileStatus.textContent = "PNG أو JPEG أو WebP (الحد الأقصى 2 ميغابايت)";
    return;
  }
  if (file.size > MAX_LOGO_BYTES) {
    setCustomLogo("");
    showToast(els, "يجب ألا يتجاوز حجم صورة الشعار 2 ميغابايت.");
    return;
  }
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    setCustomLogo(String(reader.result || ""));
    els.logoFileStatus.textContent = `تم التحميل: ${file.name}`;
    showToast(els, `تم تحميل الشعار: ${file.name}`);
  });
  reader.readAsDataURL(file);
}

function wireLogoDropzoneModal(els) {
  const openModal = () => {
    els.logoModalBackdrop.hidden = false;
    els.logoModalBackdrop.classList.remove("hidden");
    els.logoModal.classList.remove("is-zipping", "is-slamming");
    void els.logoModal.offsetWidth;
    els.logoModal.classList.add("is-slamming");
  };

  const closeModal = () => {
    if (els.logoModalBackdrop.hidden) {
      return;
    }
    els.logoModal.classList.remove("is-slamming");
    els.logoModal.classList.add("is-zipping");
    setTimeout(() => {
      els.logoModalBackdrop.hidden = true;
      els.logoModalBackdrop.classList.add("hidden");
      els.logoModal.classList.remove("is-zipping");
    }, 220);
  };

  els.openLogoModalBtn.addEventListener("click", openModal);
  els.logoCloseBtn.addEventListener("click", closeModal);
  els.logoModalBackdrop.addEventListener("click", (e) => {
    if (e.target === els.logoModalBackdrop) {
      closeModal();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.logoModalBackdrop.hidden) {
      closeModal();
    }
  });

  if (els.logoDropzone) {
    const shadow = els.logoDropzone.shadowRoot;
    const innerFile = shadow && shadow.querySelector('input[type="file"]');
    const innerZone = shadow && shadow.querySelector(".zone");
    if (innerFile) {
      innerFile.addEventListener(
        "change",
        () => {
          const picked = innerFile.files && innerFile.files[0];
          if (picked) {
            handleLogoUpload(els, picked);
          }
        },
        true
      );
    }
    if (innerZone) {
      innerZone.addEventListener(
        "drop",
        (event) => {
          const dropped = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
          if (dropped) {
            handleLogoUpload(els, dropped);
          }
        },
        true
      );
    }
    els.logoDropzone.addEventListener("change", (event) => {
      if (event.detail && event.detail.name) {
        els.logoFileStatus.textContent = `تم التحميل: ${event.detail.name}`;
      }
    });
  }

  return openModal;
}

function validateBeforeSend(payload) {
  if (payload.type === "url" && !payload.url.trim()) return "يرجى إدخال الرابط المطلوب.";
  if (payload.type === "wifi" && !payload.ssid.trim()) return "يرجى إدخال اسم الشبكة (SSID).";
  if (payload.type === "email" && !payload.email.trim()) return "يرجى إدخال بريد إلكتروني صحيح.";
  if (payload.type === "text" && !payload.text.trim()) return "يرجى إدخال النص المطلوب.";
  if (payload.type === "vcard" && !payload.fullName.trim()) return "يرجى إدخال الاسم الكامل.";
  if (payload.logoMode === "custom" && !payload.logoData) return "يرجى رفع صورة الشعار أولاً.";
  return "";
}

async function handleGenerate(els) {
  const payload = readPayloadFromForm(state.activeType);
  const clientErr = validateBeforeSend(payload);
  if (clientErr) {
    showToast(els, clientErr);
    return;
  }

  setLoading(els, true);

  try {
    const { blob, filename, dimensions } = await requestQrPng(payload);
    setPreviewResult(blob, filename, dimensions);
    renderPreview(els, state.previewUrl, state.filename, state.dimensions);
    els.generateBtn.done?.();
    showToast(els, "تم إنشاء رمز QR بنجاح");
    if (window.matchMedia("(max-width: 860px)").matches) {
      els.previewImage.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  } catch (err) {
    showToast(els, err instanceof Error ? err.message : "تعذر إنشاء رمز QR.");
  } finally {
    setLoading(els, false);
  }
}

async function init() {
  const els = getElements();

  if (els.typeTabs) {
    els.typeTabs.addEventListener("change", (event) => {
      const nextType = event.detail?.value || els.typeTabs.value || "url";
      setActiveType(nextType);
      renderActiveTab(els, state.activeType);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        requestAnimationFrame(() => {
          els.typeTabs.selected = els.typeTabs.selected;
        });
      });
    }
  }

  els.wifiAuth.addEventListener("change", (event) => {
    const val = event.detail?.value ?? els.wifiAuth.value;
    if (val) {
      els.wifiAuth.value = val;
    }
    renderWifiAuthVisibility(els);
  });
  const openLogoModal = wireLogoDropzoneModal(els);

  els.logoMode.addEventListener("change", (event) => {
    const val = event.detail?.value ?? els.logoMode.value;
    if (val) {
      els.logoMode.value = val;
    }
    renderLogoMode(els);
    if (val === "custom") {
      openLogoModal();
    }
  });

  const colorDialog = createColorDialog();
  wireColorPair(els.fillColor, els.fillHex, "اختر لون الرمز", colorDialog);
  wireColorPair(els.backColor, els.backHex, "اختر لون الخلفية", colorDialog);

  for (const swatch of els.swatches) {
    swatch.addEventListener("click", () => {
      const color = swatch.dataset.color;
      for (const s of els.swatches) {
        s.setAttribute("aria-checked", s === swatch ? "true" : "false");
      }
      setTriggerColor(els.fillColor, color);
      els.fillHex.value = color;

      const fx = window.SakugaFX;
      if (fx && !fx.calm) {
        const c = fx.at(swatch);
        fx.ticks(c.x, c.y, { dir: -2.3, n: 4, r: 20, len: 15, fan: 0.36, life: 0.5 });
        fx.lines(c.x - 26, c.y + 18, { n: 3, dir: 2.6, len: 26, spread: 6 });
        fx.puff(c.x + 26, c.y - 22, { size: 8, n: 3, vx: 16, vy: -14, life: 0.7 });
        fx.later(120, () => fx.puff(c.x + 78, c.y + 2, { size: 7, n: 3, vx: 10, vy: -10, life: 0.6 }));
        fx.sfx("pon", c.x + 70, c.y - 76, { size: 86, rot: 0.06, life: 0.8, ...fx.hollow() });
      }
    });
  }

  for (const skInput of els.form.querySelectorAll("sakuga-input")) {
    const inner = skInput.shadowRoot && skInput.shadowRoot.querySelector("input");
    if (inner && !skInput.classList.contains("ltr-input")) {
      inner.setAttribute("dir", "auto");
    }
    skInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        els.form.requestSubmit();
      }
    });
  }

  els.downloadBtn.addEventListener("click", () => {
    if (!state.previewUrl || els.downloadBtn.disabled) {
      return;
    }
    const link = document.createElement("a");
    link.href = state.previewUrl;
    link.download = state.filename;
    link.click();
  });

  const allSelects = Array.from(document.querySelectorAll("sakuga-select"));
  for (const sel of allSelects) {
    sel.addEventListener("pointerdown", () => {
      for (const other of allSelects) {
        if (other !== sel && other.open) {
          other.close?.(false);
        }
      }
    });
  }
  document.addEventListener("pointerdown", (event) => {
    const path = event.composedPath ? event.composedPath() : [];
    for (const sel of allSelects) {
      if (sel.open && !path.includes(sel)) {
        sel.close?.(false);
      }
    }
  });

  els.form.addEventListener("submit", (event) => {
    event.preventDefault();
    handleGenerate(els);
  });

  try {
    const cfg = await fetchConfig();
    state.hasDefaultLogo = Boolean(cfg.hasDefaultLogo);
    if (state.hasDefaultLogo) {
      els.logoMode.value = "default";
    } else {
      els.logoMode.value = "none";
    }
    renderLogoMode(els);
  } catch {
    els.logoMode.value = "none";
  }
}

init();
