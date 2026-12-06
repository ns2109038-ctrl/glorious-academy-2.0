import React from "react";
import { ChevronRight, Edit3 } from "lucide-react";

export function Management({title, items, onSelect}) {
  return (
    <div className="panel">
      <div className="panel-head"><h3>{title}</h3><Edit3 size={17}/></div>
      {items.map(x => (
        <div className="setting-row" key={x} onClick={() => onSelect && onSelect(x)} style={{ cursor: "pointer" }}>
          <span>{x}</span>
          <ChevronRight size={17}/>
        </div>
      ))}
    </div>
  );
}
export default Management;
