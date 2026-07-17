import { useRef, useEffect, useState, useCallback } from 'react';
import lottie from 'lottie-web';

const COMP_W = 360;
const COMP_H = 800;

/**
 * Preview Lottie realtime trong khung điện thoại:
 * tự scale theo container, play/pause, tua frame, loop,
 * overlay khi đang build / chưa có dữ liệu.
 */
export default function PreviewPanel({ animationData, building }) {
  const containerRef = useRef(null);
  const screenRef = useRef(null);
  const animRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [loop, setLoop] = useState(true);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [totalFrames, setTotalFrames] = useState(140);
  const [scale, setScale] = useState(0.6);
  const loopRef = useRef(true);

  // Scale comp 360×800 khớp CHÍNH XÁC vùng màn hình (không tính padding khung,
  // nếu không mép phải sẽ bị cắt)
  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth > 0) setScale(el.clientWidth / COMP_W);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    loopRef.current = loop;
    if (animRef.current) animRef.current.loop = loop;
  }, [loop]);

  useEffect(() => {
    if (!containerRef.current || !animationData) return;

    const anim = lottie.loadAnimation({
      container: containerRef.current,
      renderer: 'canvas',
      loop: loopRef.current,
      autoplay: true,
      animationData,
    });
    animRef.current = anim;

    anim.addEventListener('DOMLoaded', () => {
      setIsPlaying(true);
      setTotalFrames(Math.floor(anim.totalFrames));
    });
    const onFrame = () => setCurrentFrame(Math.floor(anim.currentFrame));
    anim.addEventListener('enterFrame', onFrame);
    anim.addEventListener('complete', () => setIsPlaying(false));

    return () => {
      anim.destroy();
      animRef.current = null;
    };
  }, [animationData]);

  const togglePlay = useCallback(() => {
    const anim = animRef.current;
    if (!anim) return;
    if (isPlaying) {
      anim.pause();
      setIsPlaying(false);
    } else {
      if (anim.currentFrame >= anim.totalFrames - 1) anim.goToAndPlay(0, true);
      else anim.play();
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const replay = useCallback(() => {
    animRef.current?.goToAndPlay(0, true);
    setIsPlaying(true);
  }, []);

  const handleScrub = useCallback((e) => {
    const frame = parseInt(e.target.value, 10);
    if (animRef.current) {
      animRef.current.goToAndStop(frame, true);
      setCurrentFrame(frame);
      setIsPlaying(false);
    }
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-4 w-full lg:h-full">
      {/* Khung điện thoại */}
      <div className="phone-frame">
        <div ref={screenRef} className="phone-screen">
          <div
            ref={containerRef}
            style={{
              width: COMP_W,
              height: COMP_H,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          />
          {/* Overlay trạng thái */}
          {building && (
            <div className="preview-overlay">
              <div className="spinner" />
              <span className="text-sm text-[var(--color-text-secondary)]">
                Đang tạo animation…
              </span>
            </div>
          )}
          {!building && !animationData && (
            <div className="preview-overlay">
              <span className="text-3xl">🤐</span>
              <span className="text-sm text-[var(--color-text-muted)] text-center px-6">
                Preview sẽ hiện ở đây
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Điều khiển */}
      <div className="w-full max-w-[320px] flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <button
            className="btn-icon"
            onClick={togglePlay}
            disabled={!animationData}
            aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          <button className="btn-icon" onClick={replay} disabled={!animationData} aria-label="Phát lại">
            ↺
          </button>
          <input
            type="range"
            min="0"
            max={Math.max(totalFrames - 1, 1)}
            value={Math.min(currentFrame, totalFrames - 1)}
            onChange={handleScrub}
            disabled={!animationData}
            className="flex-1"
          />
          <button
            className={`btn-icon !w-auto px-2.5 text-xs ${loop ? 'active' : ''}`}
            onClick={() => setLoop(!loop)}
            aria-label="Lặp lại"
            title="Lặp lại"
          >
            Loop
          </button>
        </div>
        <div className="flex justify-between text-xs text-[var(--color-text-muted)]">
          <span>Frame {currentFrame} / {totalFrames}</span>
          <span>360×800 · 60fps</span>
        </div>
      </div>
    </div>
  );
}
