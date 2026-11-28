import React from "react";
import { Card } from "../components/common/Card";
import { NoticeBanner } from "../components/common/NoticeBanner";
import {
  CONTRACT_ADDRESS,
  explorerAddressUrl,
} from "../utils/contract";

export function DashboardPage({ onNavigate }) {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Registry Overview</h1>
        </div>
        <button
          type="button"
          className="text-link"
          onClick={() => onNavigate("how")}
        >
          How it works →
        </button>
      </div>

      <NoticeBanner variant="info" title="Fuji Contract">
        Contract address: <code>{CONTRACT_ADDRESS}</code>{" "}
        <a
          href={explorerAddressUrl(CONTRACT_ADDRESS)}
          target="_blank"
          rel="noopener noreferrer"
        >
          View Contract on Snowtrace
        </a>
      </NoticeBanner>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Step 1 · Registrar</div>
          <div className="stat-value">Register Property</div>
          <div className="stat-note">Assign an owner wallet</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Step 2 · SHA-256 Seal</div>
          <div className="stat-value">Anchor Deed</div>
          <div className="stat-note">Hash and anchor the deed</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Step 3 · Public Audit</div>
          <div className="stat-value">Instant Verify</div>
          <div className="stat-note">Verify without gas</div>
        </div>
      </div>

      <Card title="Quick Actions">
        <div className="form-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate("register")}
          >
            Register Property
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate("documents")}
          >
            Anchor Deed
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate("verify")}
          >
            Verify Document
          </button>
        </div>
      </Card>
    </>
  );
}
