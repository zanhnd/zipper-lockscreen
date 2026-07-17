import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import BackgroundCard from './components/BackgroundCard';
import AssetSlot from './components/AssetSlot';
import ColorPanel from './components/ColorPanel';
import PreviewPanel from './components/PreviewPanel';
import ToastStack from './components/Toast';
import { buildLottieJSON, getDefaultAssets, downloadJSON, estimateSizeMB } from './utils/lottieBuilder';
import { processPartImage } from './utils/imageProcessing';

const PART_CONFIG = [
  { key: 'row', label: 'Răng kéo', hint: 'lặp 53 lần mỗi bên', size: '55×25' },
  { key: 'end_1', label: 'Đáy trái', hint: 'chân dây trái', size: '37×51' },
  { key: 'end_2', label: 'Đáy phải', hint: 'chân dây phải', size: '39×59' },
  { key: 'lock', label: 'Đầu khóa', hint: 'kéo từ trên xuống', size: '149×449' },
];

let toastId = 0;

export default function App() {
  const [bg, setBg] = useState(null); // data URL 720×1600 hoặc null (default)
  const [parts, setParts] = useState({}); // { row, end_1, end_2, lock } data URL đã chuẩn hóa
  const [processing, setProcessing] = useState({}); // part đang resize
  const [leftColor, setLeftColor] = useState('#000000');
  const [leftOpacity, setLeftOpacity] = useState(76);
  const [rightColor, setRightColor] = useState('#000000');
  const [rightOpacity, setRightOpacity] = useState(76);

  const [animationData, setAnimationData] = useState(null);
  const [building, setBuilding] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [exported, setExported] = useState(false);
  const exportTimer = useRef(null);

  const defaults = useMemo(() => getDefaultAssets(), []);

  const pushToast = useCallback((message, type = 'error') => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Tự động build lại JSON (debounce) mỗi khi input thay đổi — không cần nút Generate
  useEffect(() => {
    setBuilding(true);
    const timer = setTimeout(() => {
      try {
        const json = buildLottieJSON({
          bg,
          parts,
          leftColor,
          leftOpacity,
          rightColor,
          rightOpacity,
        });
        setAnimationData(json);
      } catch (err) {
        console.error(err);
        pushToast('Không tạo được animation, xem console để biết chi tiết');
      } finally {
        setBuilding(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [bg, parts, leftColor, leftOpacity, rightColor, rightOpacity, pushToast]);

  const handlePartFile = useCallback(
    async (key, file) => {
      setProcessing((prev) => ({ ...prev, [key]: true }));
      try {
        const dataURL = await processPartImage(file, key);
        setParts((prev) => ({ ...prev, [key]: dataURL }));
      } catch {
        pushToast('Không xử lý được ảnh, thử file khác');
      } finally {
        setProcessing((prev) => ({ ...prev, [key]: false }));
      }
    },
    [pushToast]
  );

  const handlePartReset = useCallback((key) => {
    setParts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleExport = useCallback(() => {
    if (!animationData) return;
    downloadJSON(animationData, 'zipper-lockscreen.json');
    setExported(true);
    pushToast('Đã tải xuống zipper-lockscreen.json', 'success');
    clearTimeout(exportTimer.current);
    exportTimer.current = setTimeout(() => setExported(false), 2500);
  }, [animationData, pushToast]);

  const customCount = Object.keys(parts).length + (bg ? 1 : 0);
  const sizeMB = useMemo(() => estimateSizeMB(animationData), [animationData]);

  return (
    <div className="h-dvh flex flex-col overflow-hidden">
      {/* Header */}
      <header className="app-header shrink-0">
        <div className="app-container flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-base font-semibold tracking-tight truncate">
              Zipper Lockscreen
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {sizeMB && (
              <span className="text-xs text-[var(--color-text-muted)] hidden md:inline">
                ~{sizeMB} MB
              </span>
            )}
            <button
              className="btn-primary !py-2.5"
              onClick={handleExport}
              disabled={!animationData || building}
            >
              {exported ? '✓ Đã tải' : 'Xuất JSON'}
            </button>
          </div>
        </div>
      </header>

      {/* Main: grid 3 cột — Ảnh nền | Linh kiện + Màu nền | Preview */}
      <main className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
        <div className="app-container h-full">
          <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px] gap-6 lg:h-full pt-8 pb-6 lg:pt-12 lg:pb-8">
            {/* Content: Ảnh nền + (Linh kiện / Màu nền) — 2 cột tự cân chiều cao với nhau */}
            <div className="order-2 lg:order-1 min-h-0 lg:h-full lg:overflow-y-auto">
              <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)] gap-6 items-stretch">
                {/* Cột trái: Ảnh nền — đáy thẳng hàng với đáy cột giữa */}
                <BackgroundCard value={bg} onChange={setBg} onError={pushToast} />

                {/* Cột giữa: Linh kiện (trên) + Màu nền dây kéo (dưới) */}
                <div className="flex flex-col gap-6">
                <section className="panel-card">
                  <header className="panel-header">
                    <h2 className="panel-title">Linh kiện dây kéo</h2>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {customCount > 0 ? `${customCount} ảnh tùy chỉnh` : 'Bộ mặc định'}
                    </span>
                  </header>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
                    {PART_CONFIG.map(({ key, label, hint, size }) => (
                      <AssetSlot
                        key={key}
                        label={label}
                        hint={hint}
                        size={size}
                        customSrc={parts[key]}
                        defaultSrc={defaults[key]}
                        processing={!!processing[key]}
                        onFile={(file) => handlePartFile(key, file)}
                        onReset={() => handlePartReset(key)}
                        onError={pushToast}
                      />
                    ))}
                  </div>
                </section>

                <ColorPanel
                  leftColor={leftColor}
                  leftOpacity={leftOpacity}
                  rightColor={rightColor}
                  rightOpacity={rightOpacity}
                  onLeftColorChange={setLeftColor}
                  onLeftOpacityChange={setLeftOpacity}
                  onRightColorChange={setRightColor}
                  onRightOpacityChange={setRightOpacity}
                />
                </div>
              </div>
            </div>

            {/* Cột phải: Preview — cố định trong viewport */}
            <aside className="order-1 lg:order-2 min-h-0 lg:h-full">
              <div className="panel-card lg:h-full flex flex-col !p-6">
                <header className="panel-header shrink-0">
                  <h2 className="panel-title">Preview</h2>
                  <span className="text-xs text-[var(--color-text-muted)]">Lottie v5.12.2</span>
                </header>
                <div className="flex-1 min-h-0 flex items-center justify-center">
                  <PreviewPanel animationData={animationData} building={building} />
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
