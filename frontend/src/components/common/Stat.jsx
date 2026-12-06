import React from "react";

export function Stat({label,value,icon:Icon,trend}) {
  return <div className="stat-card"><div className="stat-icon"><Icon size={20}/></div><div><span>{label}</span><strong>{value}</strong>{trend && <small className="positive">{trend}</small>}</div></div>;
}
export default Stat;
