import { useRef, useState, useCallback } from 'react';
import { isAcceptedImage } from '../utils/imageProcessing';

/**
 * 1 ô upload cho zipper part: kéo-thả hoặc click, thumbnail,
 * badge trạng thái, nút hoàn về mặc định.
 */
export default function AssetSlot({
  label,
  hint,
  size,
  customSrc,
  defaultSrc,
  processing,
  onFile,
  onReset,
  onError,
}) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const isCustom = !!customSrc;
  const displaySrc = customSrc || defaultSrc;

  const acceptFile = useCallback(
    (file) => {
      if (!file) return;
      if (!isAcceptedImage(file)) {
        onError?.(`"${label}": chỉ nhận PNG, JPG hoặc WebP`);
        return;
      }
      onFile(file);
    },
    [label, onFile, onError]
  );

  return (
    <div
      className={`asset-slot ${dragOver ? 'drag-over' : ''} ${isCustom ? 'is-custom' : ''}`}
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
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
      }}
    >
      <div className="flex items-center justify-between w-full min-h-[26px]">
        <span className="text-sm font-medium">{label}</span>
        {isCustom && (
          <button
            className="btn-secondary !py-0.5 !px-2 text-xs"
            onClick={(e) => {
              e.stopPropagation();
              onReset();
            }}
          >
            Clear
          </button>
        )}
      </div>

      <div className="asset-thumb">
        {processing ? (
          <div className="spinner" aria-label="Đang xử lý" />
        ) : (
          displaySrc && (
            <img
              src={displaySrc}
              alt={label}
              className="max-w-full max-h-full object-contain"
              style={{ imageRendering: 'pixelated' }}
            />
          )
        )}
      </div>

      <div className="w-full">
        <span className="text-xs text-[var(--color-text-muted)]">
          {size} · {hint}
        </span>
      </div>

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
    </div>
  );
}
