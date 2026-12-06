import React from "react";
import { Link } from "react-router-dom";

export function NotFound(){
  return <div className="empty"><h2>Page not found</h2><Link className="btn primary" to="/dashboard">Back to Dashboard</Link></div>
}
export default NotFound;
