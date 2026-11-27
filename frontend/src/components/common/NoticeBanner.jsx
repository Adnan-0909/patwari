import React from "react";

export function NoticeBanner({ variant = "info", title, children }) {
  return (
    <div className={`notice notice-${variant}`} role="status">
      {title && <div className="notice-title">{title}</div>}
      <div>{children}</div>
    </div>
  );
}
