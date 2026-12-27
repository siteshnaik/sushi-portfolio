import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

/**
 * An HTML sheet over any view. The native dialog keeps focus inside, closes on Esc
 * and gives focus back to whatever opened it. Render it only while it is open.
 */
export function Sheet({ title, onClose, children, className = '' }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => {
      el.close();
      // After a reload, or when the opener is gone, nothing gets the focus back.
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return;
        document.querySelector<HTMLElement>('[data-view-heading]')?.focus({ preventScroll: true });
      });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={`sheet panel ${className}`}
      aria-labelledby={heading}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault(); // the store decides, so the address stays in step
        onClose();
      }}
      onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()} // not also a "skip"
      onClick={(e) => e.target === e.currentTarget && onClose()} // the backdrop
    >
      <div className="sheet-body">
        <header className="sheet-head">
          <h2 id={heading}>{title}</h2>
          <button type="button" className="button" onClick={onClose}>
            Close
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
