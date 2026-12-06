import React from "react";
import { CheckCircle2 } from "lucide-react";

export function Feature({icon:Icon,text}) { return <div className="feature"><Icon size={18}/><span>{text}</span><CheckCircle2 size={16}/></div> }
export default Feature;
