import React from "react";
import { X } from "lucide-react";

export function Modal({children, onClose, className = "", size = ""}) {
  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size ? `modal-${size}` : ""} ${className}`.trim()}>
        <button className="modal-close" onClick={onClose} aria-label="Close modal"><X size={18}/></button>
        {children}
      </div>
    </div>
  );
}
export default Modal;
