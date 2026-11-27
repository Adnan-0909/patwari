import React from "react";

export function Topbar({ sectionTitle, onOpenMenu }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="menu-toggle-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="topbar-breadcrumb">
          <span>PATWARI</span>
          <span>/</span>
          <strong>{sectionTitle}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <span className="badge badge-blue">
          <span className="status-dot status-dot-blue" />
          Avalanche Fuji Testnet (43113)
        </span>
        <span className="badge badge-emerald">
          <span className="status-dot" />
          Contract Live · Fuji
        </span>
      </div>
    </header>
  );
}
