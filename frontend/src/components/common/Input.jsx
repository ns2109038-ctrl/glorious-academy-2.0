import React from "react";

export function Input({label, type="text", value, onChange, placeholder}) {
  return <label className="field"><span>{label}</span><input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} required /></label>;
}
export default Input;
