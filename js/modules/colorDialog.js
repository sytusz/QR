// Sakuga ground-slam color picker dialog powered by window.SakugaFX from dialog.js.

const PALETTE = [
  "#0f2344", "#111116", "#1e3a8a", "#2563eb", "#7c5cff",
  "#ff2e6c", "#be123c", "#dc2626", "#ea580c", "#d97706",
  "#16a34a", "#0f766e", "#0284c7", "#f7f5f0", "#ffffff",
];

function hexToHsl(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) {
    return { h: 0, s: 0, l: Math.round(l * 100) };
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: Math.round(h * 60), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h, s, l) {
  const s1 = s / 100;
  const l1 = l / 100;
  const c = (1 - Math.abs(2 * l1 - 1)) * s1;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l1 - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function createColorDialog() {
  const backdrop = document.getElementById("color-modal-backdrop");
  const modal = document.getElementById("color-modal");
  const titleEl = document.getElementById("color-modal-title");
  const dotEl = document.getElementById("color-modal-dot");
  const hexEl = document.getElementById("color-modal-hex");
  const gridEl = document.getElementById("color-palette-grid");
  const hueInput = document.getElementById("color-hue");
  const lightInput = document.getElementById("color-light");
  const cancelBtn = document.getElementById("color-btn-cancel");
  const confirmBtn = document.getElementById("color-btn-confirm");

  let activeColor = "#0f2344";
  let activeSat = 65;
  let onConfirm = null;
  let closing = false;
  const chips = [];

  for (const hex of PALETTE) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "palette-chip";
    btn.style.background = hex;
    btn.setAttribute("aria-label", hex);
    btn.dataset.hex = hex;
    btn.addEventListener("click", () => {
      syncColor(hex, true);
    });
    gridEl.appendChild(btn);
    chips.push(btn);
  }

  function syncColor(hex, updateSliders) {
    activeColor = hex.toLowerCase();
    dotEl.style.background = activeColor;
    hexEl.textContent = activeColor;
    for (const c of chips) {
      c.setAttribute("aria-pressed", c.dataset.hex === activeColor ? "true" : "false");
    }
    if (updateSliders) {
      const hsl = hexToHsl(activeColor);
      activeSat = hsl.s || 70;
      hueInput.value = String(hsl.h);
      lightInput.value = String(hsl.l);
    }
  }

  function fireGroundSlamFx() {
    const fx = window.SakugaFX;
    if (!fx || fx.calm) {
      return;
    }
    const r = modal.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const bottom = r.bottom;
    fx.smearTrail?.(cx, r.top - 90, cx, r.top + r.height / 2, { width: 46, life: 0.24 });
    fx.later?.(140, () => {
      fx.groundSlamSmoke?.(cx, bottom, { span: r.width * 0.65, life: 0.62 });
      fx.yutaponCubes?.(cx - r.width * 0.48, bottom - 14, { n: 3, speed: 150, size: 11, life: 0.5, dir: -2.4, arc: 0.9 });
      fx.yutaponCubes?.(cx + r.width * 0.48, bottom - 14, { n: 3, speed: 150, size: 11, life: 0.5, dir: -0.7, arc: 0.9 });
    });
  }

  function closeModal(apply) {
    if (closing || backdrop.hidden) {
      return;
    }
    closing = true;
    const fx = window.SakugaFX;
    if (fx && !fx.calm) {
      const r = modal.getBoundingClientRect();
      fx.dialogZipDismiss?.(r.left + r.width / 2, r.bottom, { height: 150, life: 0.36 });
    }
    if (apply && onConfirm) {
      onConfirm(activeColor);
    }
    modal.classList.remove("is-slamming");
    modal.classList.add("is-zipping");
    setTimeout(() => {
      backdrop.hidden = true;
      backdrop.classList.add("hidden");
      modal.classList.remove("is-zipping");
      closing = false;
    }, 220);
  }

  hueInput.addEventListener("input", () => {
    const hex = hslToHex(Number(hueInput.value), Math.max(activeSat, 65), Number(lightInput.value));
    syncColor(hex, false);
  });
  lightInput.addEventListener("input", () => {
    const hex = hslToHex(Number(hueInput.value), activeSat, Number(lightInput.value));
    syncColor(hex, false);
  });

  cancelBtn.addEventListener("click", () => closeModal(false));
  confirmBtn.addEventListener("click", () => closeModal(true));
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) {
      closeModal(false);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) {
      closeModal(false);
    }
  });

  return {
    open(title, initialHex, callback) {
      titleEl.textContent = title;
      onConfirm = callback;
      syncColor(initialHex || "#0f2344", true);
      backdrop.hidden = false;
      backdrop.classList.remove("hidden");
      modal.classList.remove("is-zipping", "is-slamming");
      void modal.offsetWidth;
      modal.classList.add("is-slamming");
      fireGroundSlamFx();
      confirmBtn.focus();
    },
  };
}
