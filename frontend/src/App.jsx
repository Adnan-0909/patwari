import React, { useState } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { Topbar } from "./components/layout/Topbar";
import { DashboardPage } from "./pages/DashboardPage";
import { RegisterPropertyPage } from "./pages/RegisterPropertyPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { VerifyDocumentPage } from "./pages/VerifyDocumentPage";
import { OwnershipHistoryPage } from "./pages/OwnershipHistoryPage";

const SECTION_TITLES = {
  dashboard: "Dashboard",
  register: "Register Property",
  documents: "Documents",
  verify: "Verify Document",
  history: "Ownership History",
};

export function App() {
  const [activeSection, setActiveSection] = useState("dashboard");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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
        onClose={() => setIsMobileMenuOpen(false)}
      />

      <div className="app-main">
        <Topbar
          sectionTitle={SECTION_TITLES[activeSection] || "Dashboard"}
          onOpenMenu={() => setIsMobileMenuOpen(true)}
        />
        <main className="app-content">{renderActiveSection()}</main>
      </div>
    </div>
  );
}

export default App;
