/** Toast notifications — góc dưới phải, tự biến mất */
export default function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <div key={t.id} className="toast" onClick={() => onDismiss(t.id)}>
          <span className="toast-mark">{t.type === 'error' ? '!' : '✓'}</span>
          <span className="text-sm">{t.message}</span>
        </div>
      ))}
    </div>
  );
}
