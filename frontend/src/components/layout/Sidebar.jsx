import React from "react";

const NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: (
      <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    id: "register",
    label: "Register Property",
    icon: (
      <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5 9.5V20h14V9.5" />
        <path d="M12 13v4M10 15h4" />
      </svg>
    ),
  },
  {
    id: "documents",
    label: "Documents",
    icon: (
      <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
        <path d="M14 3v5h5" />
        <path d="M9 13h6M9 17h4" />
      </svg>
    ),
  },
  {
    id: "verify",
    label: "Verify Document",
    icon: (
      <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
  {
    id: "history",
    label: "Ownership History",
    icon: (
      <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
  {
    id: "how",
    label: "How It Works",
    separated: true,
    icon: (
      <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9" />
        <path d="M9.8 9a2.3 2.3 0 1 1 3.8 1.7c-.9.8-1.6 1.1-1.6 2.3" />
        <path d="M12 16.5h.01" />
      </svg>
    ),
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  isOpen,
  isCollapsed,
  onClose,
}) {
  function handleSelect(id) {
    onSelectSection(id);
    onClose();
  }

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? "is-open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`sidebar ${isOpen ? "is-open" : ""} ${
          isCollapsed ? "is-collapsed" : ""
        }`}
        aria-label="Primary Navigation"
      >
        <div className="sidebar-top">
          <div className="brand">
            <div className="brand-mark">P</div>
            <div>
              <div className="brand-name">PATWARI</div>
              <div className="brand-tag">Document Integrity</div>
            </div>
            <button
              type="button"
              className="mobile-close-btn"
              onClick={onClose}
              aria-label="Close navigation menu"
            >
              ✕
            </button>
          </div>

          <nav className="nav-list">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <React.Fragment key={item.id}>
                  {item.separated && (
                    <div className="nav-section-separator" aria-hidden="true" />
                  )}
                  <button
                    type="button"
                    className={`nav-item ${isActive ? "is-active" : ""}`}
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    title={isCollapsed ? item.label : undefined}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="prototype-box">
            <strong>Prototype Notice</strong>
            PATWARI is a prototype for property document integrity and ownership
            history. It is <strong>not</strong> an official government land
            registry.
          </div>
        </div>
      </aside>
    </>
  );
}
