import lottieTemplate from '../data/lottieTemplate.json';
import { BG_OUTPUT } from './imageProcessing';

/**
 * Asset ID mapping trong template:
 *   image_0 = lock (149×449)
 *   image_1 = row (55×25)
 *   image_2 = end_1 (37×51)
 *   image_3 = end_2 (39×59)
 *   image_4 = bg (1440×2560)
 *   comp_5  = BG comp (chứa layer bg.jpg)
 */
const PART_TO_ASSET_ID = {
  lock: 'image_0',
  row: 'image_1',
  end_1: 'image_2',
  end_2: 'image_3',
};
const BG_ASSET_ID = 'image_4';
const BG_COMP_ID = 'comp_5';
const BACK_COMP_ID = 'comp_4';

/**
 * Build Lottie JSON hoàn chỉnh từ input của user.
 *
 * @param {Object} options
 * @param {string|null} options.bg - data URL ảnh nền đã crop (BG_OUTPUT size), null = dùng default
 * @param {Object} options.parts - { row, end_1, end_2, lock } data URL (đã resize chuẩn), null = default
 * @param {string} options.leftColor - hex màu nền row trái
 * @param {number} options.leftOpacity - 0–100
 * @param {string} options.rightColor - hex màu nền row phải
 * @param {number} options.rightOpacity - 0–100
 * @returns {Object} Lottie JSON object
 */
export function buildLottieJSON({
  bg = null,
  parts = {},
  leftColor = '#000000',
  leftOpacity = 76,
  rightColor = '#000000',
  rightOpacity = 76,
}) {
  const lottie = JSON.parse(JSON.stringify(lottieTemplate));

  // --- Zipper parts (đã được chuẩn hóa đúng kích thước template) ---
  for (const [part, assetId] of Object.entries(PART_TO_ASSET_ID)) {
    if (parts[part]) {
      const asset = lottie.assets.find((a) => a.id === assetId);
      if (asset) asset.p = parts[part];
    }
  }

  // --- Background ---
  // Template gốc: ảnh 1440×2560, layer scale 33.333%, chỉ hiện vùng giữa 1080×2400.
  // Với bg custom (crop đúng 9:20), patch lại asset size + transform để fill chính xác,
  // không méo, không crop thừa.
  if (bg) {
    const bgAsset = lottie.assets.find((a) => a.id === BG_ASSET_ID);
    const bgComp = lottie.assets.find((a) => a.id === BG_COMP_ID);
    if (bgAsset && bgComp?.layers?.[0]) {
      bgAsset.p = bg;
      bgAsset.w = BG_OUTPUT.w;
      bgAsset.h = BG_OUTPUT.h;
      const ks = bgComp.layers[0].ks;
      ks.a.k = [BG_OUTPUT.w / 2, BG_OUTPUT.h / 2, 0];
      ks.p.k = [180, 400, 0];
      const s = Math.round((360 / BG_OUTPUT.w) * 100000) / 1000; // 9:20 nên x = y
      ks.s.k = [s, s, 100];
    }
  }

  // --- Màu + opacity nền row (shape layers trong comp "back") ---
  const backComp = lottie.assets.find((a) => a.id === BACK_COMP_ID);
  if (backComp?.layers) {
    for (const layer of backComp.layers) {
      if (layer.nm !== 'row_bg_left' && layer.nm !== 'row_bg_right') continue;
      const isLeft = layer.nm === 'row_bg_left';
      applyShapeStyle(
        layer,
        hexToLottieColor(isLeft ? leftColor : rightColor),
        isLeft ? leftOpacity : rightOpacity
      );
    }
  }

  return lottie;
}

/**
 * Set fill color + opacity cho shape layer.
 * Lưu ý: opacity gốc của template nằm ở group transform (tr.o = 76),
 * nên phải set tại đó (hoặc reset về 100 rồi set ở fill) — set ở layer ks.o
 * sẽ bị NHÂN với 76% ngầm định.
 */
function applyShapeStyle(layer, color, opacity) {
  if (layer.ks?.o?.a === 0) layer.ks.o.k = 100;
  const walk = (shapes) => {
    for (const shape of shapes) {
      if (shape.ty === 'fl') {
        if (shape.c?.a === 0) shape.c.k = [...color, 1];
        if (shape.o?.a === 0) shape.o.k = 100;
      }
      if (shape.ty === 'tr' && shape.o?.a === 0) {
        shape.o.k = opacity;
      }
      if (shape.it) walk(shape.it);
    }
  };
  if (layer.shapes) walk(layer.shapes);
}

/** Lấy default assets (base64) từ template để hiển thị thumbnail + fallback */
export function getDefaultAssets() {
  const byId = {};
  lottieTemplate.assets.forEach((asset) => {
    if (asset.p && asset.p.startsWith('data:')) byId[asset.id] = asset.p;
  });
  return {
    bg: byId[BG_ASSET_ID],
    row: byId[PART_TO_ASSET_ID.row],
    end_1: byId[PART_TO_ASSET_ID.end_1],
    end_2: byId[PART_TO_ASSET_ID.end_2],
    lock: byId[PART_TO_ASSET_ID.lock],
  };
}

/** Hex (#rrggbb) → [r, g, b] trong khoảng 0–1 */
export function hexToLottieColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return [r, g, b];
}

/** Download JSON object thành file */
export function downloadJSON(json, filename = 'zipper-lockscreen.json') {
  const str = JSON.stringify(json);
  const blob = new Blob([str], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Ước lượng dung lượng JSON (MB, 1 chữ số thập phân) */
export function estimateSizeMB(json) {
  if (!json) return null;
  return (JSON.stringify(json).length / 1024 / 1024).toFixed(1);
}
