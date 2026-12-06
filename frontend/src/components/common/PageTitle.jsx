import React from "react";

export function PageTitle({title, subtitle, action}) {
  return <div className="page-title"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}
export default PageTitle;
