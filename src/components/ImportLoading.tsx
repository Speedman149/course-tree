import {useEffect, useRef} from 'react';
import {createPortal} from 'react-dom';

/** Keep lazy loading cancellable and accessible even on a slow connection. */
export default function ImportLoading({onClose,title='ייבוא מ־Cheesefork'}: {onClose: () => void;title?:string}) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => close.current?.focus());
    const escape = (event: KeyboardEvent) => {if (event.key === 'Escape') onClose();};
    document.addEventListener('keydown', escape);
    return () => {cancelAnimationFrame(frame); document.removeEventListener('keydown', escape);};
  }, [onClose]);
  return createPortal(<div className="modal-overlay cheesefork-overlay" style={{inset: 0}} onPointerDown={event => {if (event.target === event.currentTarget) onClose();}}>
    <div className="modal cheesefork-modal" dir="rtl" role="dialog" aria-modal="true" aria-label={title} onKeyDown={event => {if (event.key === 'Tab') {event.preventDefault(); close.current?.focus();}}}>
      <header className="cheesefork-heading"><h2>{title}</h2><button ref={close} type="button" className="icon-button" aria-label="סגירת הייבוא" onClick={onClose}>×</button></header>
      <div className="cheesefork-body"><p role="status">{title==='ייבוא מ־Cheesefork'?'פותחים את הייבוא…':'פותחים את החלון…'}</p></div>
    </div>
  </div>, document.body);
}
