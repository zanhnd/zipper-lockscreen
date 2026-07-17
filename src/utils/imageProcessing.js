/**
 * Image processing helpers — chuẩn hóa ảnh user upload về đúng kích thước
 * mà Lottie template mong đợi, tránh méo hình khi renderer stretch ảnh.
 */

/** Kích thước chuẩn của từng zipper part trong template */
export const PART_DIMENSIONS = {
  row: { w: 55, h: 25 },
  end_1: { w: 37, h: 51 },
  end_2: { w: 39, h: 59 },
  lock: { w: 149, h: 449 },
};

/** Kích thước output cho ảnh nền (aspect 9:20, đủ nét cho màn hình phone) */
export const BG_OUTPUT = { w: 720, h: 1600 };

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function isAcceptedImage(file) {
  return file && ACCEPTED_TYPES.includes(file.type);
}

/** Đọc File → HTMLImageElement */
export function fileToImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Không đọc được file ảnh'));
    };
    img.src = url;
  });
}

/**
 * Resize ảnh part về đúng kích thước template theo kiểu "contain":
 * giữ nguyên tỉ lệ, phần thừa để trong suốt → không bao giờ méo hình.
 * Trả về PNG data URL.
 */
export async function processPartImage(file, partKey) {
  const dims = PART_DIMENSIONS[partKey];
  if (!dims) throw new Error(`Không có part: ${partKey}`);
  const img = await fileToImage(file);

  const canvas = document.createElement('canvas');
  canvas.width = dims.w;
  canvas.height = dims.h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const scale = Math.min(dims.w / img.width, dims.h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (dims.w - dw) / 2, (dims.h - dh) / 2, dw, dh);

  return canvas.toDataURL('image/png');
}

/** Đọc file → data URL (dùng cho cropper source) */
export function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error('Không đọc được file'));
    reader.readAsDataURL(file);
  });
}
