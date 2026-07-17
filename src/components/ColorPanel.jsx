import { HexAlphaColorPicker, HexColorInput } from 'react-colorful';
import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';

function ColorControl({ label, color, opacity, onColorChange, onOpacityChange }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const wrapRef = useRef(null);
  const popRef = useRef(null);
  const btnRef = useRef(null);

  // Gộp opacity vào kênh alpha của picker (#rrggbbaa)
  const alphaHex = `${color}${Math.round((opacity / 100) * 255)
    .toString(16)
    .padStart(2, '0')}`;

  const handlePick = useCallback(
    (v) => {
      onColorChange(v.slice(0, 7));
      if (v.length === 9) {
        onOpacityChange(Math.round((parseInt(v.slice(7, 9), 16) / 255) * 100));
      }
    },
    [onColorChange, onOpacityChange]
  );

  const close = useCallback(() => {
    setOpen(false);
    setPos(null);
  }, []);

  // Đóng khi click ngoài / cuộn container / resize
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) close();
    };
    const onScroll = (e) => {
      if (popRef.current && popRef.current.contains(e.target)) return;
      close();
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
    };
  }, [open, close]);

  // Định vị kiểu context menu: ưu tiên mở xuống dưới, gần mép dưới thì lật lên trên,
  // luôn kẹp trong viewport — position:fixed nên không bao giờ đẩy layout bên ngoài
  useLayoutEffect(() => {
    if (!open || !popRef.current || !btnRef.current) return;
    const pop = popRef.current.getBoundingClientRect();
    const btn = btnRef.current.getBoundingClientRect();
    const m = 8;
    let top = btn.bottom + m;
    if (top + pop.height > window.innerHeight - m) top = btn.top - pop.height - m;
    top = Math.min(Math.max(top, m), window.innerHeight - pop.height - m);
    let left = btn.right - pop.width;
    left = Math.min(Math.max(left, m), window.innerWidth - pop.width - m);
    setPos({ top, left });
  }, [open]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-sm">{label}</span>
        <div className="flex items-center gap-2" ref={wrapRef}>
          <button
            ref={btnRef}
            className="w-7 h-7 border border-[var(--color-border-strong)] cursor-pointer"
            style={{ backgroundColor: color }}
            onClick={() => (open ? close() : setOpen(true))}
            aria-label={`Chọn màu ${label}`}
          />
          <span className="text-xs font-mono text-[var(--color-text-muted)] w-16">{color}</span>
          {open && (
            <div
              ref={popRef}
              className="color-popover"
              style={{
                top: pos?.top ?? 0,
                left: pos?.left ?? 0,
                visibility: pos ? 'visible' : 'hidden',
              }}
            >
              <HexAlphaColorPicker color={alphaHex} onChange={handlePick} />
              <HexColorInput
                color={alphaHex}
                onChange={handlePick}
                prefixed
                alpha
                className="color-hex-input"
              />
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-[var(--color-text-muted)] w-14 shrink-0">Độ mờ</span>
        <input
          type="range"
          min="0"
          max="100"
          value={opacity}
          onChange={(e) => onOpacityChange(parseInt(e.target.value, 10))}
          className="flex-1"
        />
        <span className="text-xs font-mono text-[var(--color-text-secondary)] w-10 text-right">
          {opacity}%
        </span>
      </div>
    </div>
  );
}

/** Panel chỉnh màu + độ mờ nền dây kéo 2 bên */
export default function ColorPanel({
  leftColor,
  leftOpacity,
  rightColor,
  rightOpacity,
  onLeftColorChange,
  onLeftOpacityChange,
  onRightColorChange,
  onRightOpacityChange,
}) {
  return (
    <section className="panel-card">
      <header className="panel-header">
        <h2 className="panel-title">Màu nền dây kéo</h2>
      </header>
      <div className="flex flex-col gap-4">
        <ColorControl
          label="Bên trái"
          color={leftColor}
          opacity={leftOpacity}
          onColorChange={onLeftColorChange}
          onOpacityChange={onLeftOpacityChange}
        />
        <div className="h-px bg-[var(--color-border)]" />
        <ColorControl
          label="Bên phải"
          color={rightColor}
          opacity={rightOpacity}
          onColorChange={onRightColorChange}
          onOpacityChange={onRightOpacityChange}
        />
      </div>
    </section>
  );
}
