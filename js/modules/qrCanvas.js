// Client-side HTML5 Canvas QR renderer with circle/square center logo badges.

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("تعذر قراءة صورة الشعار."));
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawLogoBadge(ctx, logo, qrSize, logoScale, badgeShape, borderColor) {
  const lw = logo.naturalWidth || logo.width;
  const lh = logo.naturalHeight || logo.height;
  if (!lw || !lh) {
    return;
  }

  if (badgeShape === "circle") {
    const diameter = Math.max(24, Math.round(qrSize * logoScale));
    const radius = diameter / 2;
    const cx = qrSize / 2;
    const cy = qrSize / 2;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    const innerD = Math.max(8, diameter - 16);
    const diag = Math.hypot(lw, lh);
    const ratio = innerD / diag;
    const tw = Math.max(1, Math.round(lw * ratio));
    const th = Math.max(1, Math.round(lh * ratio));
    ctx.drawImage(logo, cx - tw / 2, cy - th / 2, tw, th);
    ctx.restore();
    return;
  }

  const maxSide = Math.max(1, Math.round(qrSize * logoScale));
  const ratio = Math.min(maxSide / lw, maxSide / lh);
  const tw = Math.max(1, Math.round(lw * ratio));
  const th = Math.max(1, Math.round(lh * ratio));
  const pad = 10;
  const bw = tw + pad * 2;
  const bh = th + pad * 2;
  const bx = Math.round((qrSize - bw) / 2);
  const by = Math.round((qrSize - bh) / 2);

  ctx.save();
  drawRoundedRect(ctx, bx, by, bw, bh, 14);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = borderColor;
  ctx.stroke();
  ctx.drawImage(logo, bx + pad, by + pad, tw, th);
  ctx.restore();
}

export async function renderQrToBlob(data, options) {
  if (typeof window.qrcode !== "function") {
    throw new Error("تعذر تحميل محرك إنشاء رمز QR.");
  }

  // Ensure UTF-8 encoding works cleanly for Arabic text and symbols.
  window.qrcode.stringToBytes = (str) => Array.from(new TextEncoder().encode(str));

  const fillColor = HEX_RE.test(options.fillColor || "") ? options.fillColor : "#0f2344";
  const backColor = HEX_RE.test(options.backColor || "") ? options.backColor : "#ffffff";
  const boxSize = Math.min(30, Math.max(4, Number(options.boxSize) || 24));
  const border = Math.min(10, Math.max(1, Number(options.border) || 2));
  const logoScale = Math.min(0.45, Math.max(0.05, Number(options.logoScale) || 0.35));
  const badgeShape = options.badgeShape === "square" ? "square" : "circle";

  let logoImg = null;
  if (options.logoMode === "custom") {
    if (!options.logoData) {
      throw new Error("يرجى رفع صورة الشعار أولاً.");
    }
    logoImg = await loadImage(options.logoData);
  } else if (options.logoMode === "default") {
    try {
      logoImg = await loadImage("./logo.png");
    } catch {
      logoImg = null;
    }
  }

  const qr = window.qrcode(0, logoImg ? "H" : "M");
  try {
    qr.addData(data, "Byte");
    qr.make();
  } catch {
    throw new Error("البيانات طويلة جداً لإنشاء رمز QR.");
  }

  const count = qr.getModuleCount();
  const totalModules = count + border * 2;
  const pixelSize = totalModules * boxSize;

  const canvas = document.createElement("canvas");
  canvas.width = pixelSize;
  canvas.height = pixelSize;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = backColor;
  ctx.fillRect(0, 0, pixelSize, pixelSize);

  ctx.fillStyle = fillColor;
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) {
        ctx.fillRect((col + border) * boxSize, (row + border) * boxSize, boxSize, boxSize);
      }
    }
  }

  if (logoImg) {
    drawLogoBadge(ctx, logoImg, pixelSize, logoScale, badgeShape, fillColor);
  }

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error("تعذر تصدير صورة PNG."));
    }, "image/png");
  });

  return { blob, dimensions: `${pixelSize}x${pixelSize}` };
}
