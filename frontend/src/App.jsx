import React, { useEffect, useState } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { Topbar } from "./components/layout/Topbar";
import { DashboardPage } from "./pages/DashboardPage";
import { RegisterPropertyPage } from "./pages/RegisterPropertyPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { VerifyDocumentPage } from "./pages/VerifyDocumentPage";
import { OwnershipHistoryPage } from "./pages/OwnershipHistoryPage";
import { HowItWorksPage } from "./pages/HowItWorksPage";

const SECTION_TITLES = {
  dashboard: "Dashboard",
  register: "Register Property",
  documents: "Documents",
  verify: "Verify Document",
  history: "Ownership History",
  how: "How It Works",
};

export function App() {
  const [activeSection, setActiveSection] = useState("dashboard");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () => window.localStorage.getItem("patwari-sidebar-collapsed") === "true"
  );
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem("patwari-theme");
    const initialTheme =
      savedTheme === "light" || savedTheme === "dark"
        ? savedTheme
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    document.documentElement.dataset.theme = initialTheme;
    return initialTheme;
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("patwari-theme", theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem(
      "patwari-sidebar-collapsed",
      String(isSidebarCollapsed)
    );
  }, [isSidebarCollapsed]);

  function handleSidebarToggle() {
    if (window.matchMedia("(max-width: 767px)").matches) {
      setIsMobileMenuOpen((isOpen) => !isOpen);
      return;
    }
    setIsSidebarCollapsed((isCollapsed) => !isCollapsed);
  }

  function renderActiveSection() {
    switch (activeSection) {
      case "register":
        return <RegisterPropertyPage />;
      case "documents":
        return <DocumentsPage />;
      case "verify":
        return <VerifyDocumentPage />;
      case "history":
        return <OwnershipHistoryPage />;
      case "how":
        return <HowItWorksPage />;
      case "dashboard":
      default:
        return <DashboardPage onNavigate={setActiveSection} />;
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        isOpen={isMobileMenuOpen}
        isCollapsed={isSidebarCollapsed}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      <div className="app-main">
        <Topbar
          sectionTitle={SECTION_TITLES[activeSection] || "Dashboard"}
          onToggleSidebar={handleSidebarToggle}
          isSidebarCollapsed={isSidebarCollapsed}
          theme={theme}
          onToggleTheme={() =>
            setTheme((currentTheme) =>
              currentTheme === "light" ? "dark" : "light"
            )
          }
        />
        <main className="app-content">{renderActiveSection()}</main>
      </div>
    </div>
  );
}

export default App;
