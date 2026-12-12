import { useEffect, useRef } from "react";

export default function Modal({ title, onClose, children }) {
  const box = useRef(null);
  const closeRef = useRef(onClose);   // always the latest onClose, without re-running the effect below
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement;
    const first = box.current.querySelector("input:not([readonly]), textarea, select");
    (first || box.current).focus();

    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") {   // keep keyboard focus inside the dialog
        const items = box.current.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), select, textarea");
        if (!items.length) return;
        const a = items[0], z = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      if (previous && previous.focus) previous.focus();
    };
  }, []);   // runs once when the dialog opens, so typing never moves the focus

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && closeRef.current()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={box} tabIndex={-1}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}