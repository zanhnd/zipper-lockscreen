import { useState, useRef, useCallback } from 'react';
import Cropper from 'react-cropper';
import { BG_OUTPUT, isAcceptedImage, fileToDataURL } from '../utils/imageProcessing';

const ASPECT = 360 / 800; // 9:20

/**
 * Card upload ảnh nền: kéo-thả / click → crop modal 9:20 → data URL 720×1600.
 */
export default function BackgroundCard({ value, onChange, onError }) {
  const [rawImage, setRawImage] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const cropperRef = useRef(null);
  const inputRef = useRef(null);

  const acceptFile = useCallback(
    async (file) => {
      if (!file) return;
      if (!isAcceptedImage(file)) {
        onError?.('Ảnh nền: chỉ nhận PNG, JPG hoặc WebP');
        return;
      }
      try {
        setRawImage(await fileToDataURL(file));
      } catch {
        onError?.('Không đọc được file ảnh nền');
      }
    },
    [onError]
  );

  const handleCrop = useCallback(() => {
    const cropper = cropperRef.current?.cropper;
    if (!cropper) return;
    const canvas = cropper.getCroppedCanvas({
      width: BG_OUTPUT.w,
      height: BG_OUTPUT.h,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high',
    });
    onChange(canvas.toDataURL('image/jpeg', 0.9));
    setRawImage(null);
  }, [onChange]);

  return (
    <section className="panel-card flex flex-col">
      <header className="panel-header">
        <h2 className="panel-title">Ảnh nền</h2>
        {value && (
          <button
            className="btn-secondary !py-0.5 !px-2 text-xs"
            onClick={() => onChange(null)}
          >
            Clear
          </button>
        )}
      </header>

      {/* Crop modal */}
      {rawImage && (
        <div className="modal-overlay">
          <div className="modal-panel">
            <div className="mb-4">
              <h3 className="text-sm font-semibold mb-1">Cắt ảnh nền</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Kéo và zoom để chọn vùng hiển thị (tỉ lệ 9:20 — màn hình khóa).
              </p>
            </div>
            <div className="cropper-box">
              <Cropper
                ref={cropperRef}
                src={rawImage}
                style={{ height: '100%', width: '100%' }}
                aspectRatio={ASPECT}
                guides
                viewMode={1}
                background={false}
                responsive
                checkOrientation={false}
                autoCropArea={1}
              />
            </div>
            <div className="flex gap-3 justify-end mt-4">
              <button className="btn-secondary" onClick={() => setRawImage(null)}>
                Hủy
              </button>
              <button className="btn-primary" onClick={handleCrop}>
                Cắt & áp dụng
              </button>
            </div>
          </div>
        </div>
      )}

      {value ? (
        <div className="flex flex-col items-center gap-4">
          <img
            src={value}
            alt="Ảnh nền"
            className="w-full max-w-[190px] aspect-[9/20] object-cover border border-[var(--color-border-strong)]"
          />
          <span className="text-xs text-[var(--color-text-muted)]">
            Đã cắt theo tỉ lệ 9:20
          </span>
          <button
            className="btn-secondary text-xs whitespace-nowrap"
            onClick={() => inputRef.current?.click()}
          >
            Đổi ảnh
          </button>
        </div>
      ) : (
        <div
          className={`drop-zone flex-1 w-full min-h-[280px] !p-4 flex flex-col items-center justify-center ${dragOver ? 'drag-over' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            acceptFile(e.dataTransfer.files[0]);
          }}
        >
          <p className="text-sm text-[var(--color-text-secondary)]">
            Thả ảnh vào đây hoặc bấm để chọn
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-2">
            PNG / JPG / WebP — sẽ được cắt theo 9:20
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          acceptFile(e.target.files[0]);
          e.target.value = '';
        }}
      />
    </section>
  );
}
