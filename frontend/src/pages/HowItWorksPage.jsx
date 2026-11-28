import React from "react";
import { Card } from "../components/common/Card";
import {
  CONTRACT_ADDRESS,
  explorerAddressUrl,
} from "../utils/contract";

const STEPS = [
  {
    number: "01",
    title: "Register the property",
    description:
      "The contract registrar assigns a Property ID to an owner wallet. This write is restricted by the contract's onlyOwner access control.",
  },
  {
    number: "02",
    title: "Anchor the deed",
    description:
      "The browser computes a SHA-256 fingerprint from the selected file. The contract stores that 32-byte digest with the document record; the file itself is not uploaded.",
  },
  {
    number: "03",
    title: "Verify and audit",
    description:
      "Anyone can compare a file fingerprint against the registry using a public, zero-gas read. Property transfer events provide an on-chain ownership audit trail.",
  },
];

export function HowItWorksPage() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">How It Works</h1>
          <p className="page-subtitle">
            Registry lifecycle, document privacy, and on-chain accountability.
          </p>
        </div>
      </div>

      <div className="how-steps">
        {STEPS.map((step) => (
          <Card key={step.number} className="how-step-card">
            <div className="how-step-number">{step.number}</div>
            <h2 className="card-title">{step.title}</h2>
            <p className="how-step-description">{step.description}</p>
          </Card>
        ))}
      </div>

      <div className="two-col-grid">
        <Card title="Privacy & SHA-256 Integrity">
          <p>
            Uploaded documents stay in the user&apos;s browser; the contract
            stores no file bytes. The file&apos;s on-chain fingerprint is a
            32-byte SHA-256 digest on Avalanche Fuji. The contract tracks
            fingerprints in <code>registeredHashes</code> and rejects
            duplicates, so the same document digest cannot be registered
            twice.
          </p>
        </Card>

        <Card title="Access Control & Accountability">
          <p>
            Registry writes are restricted to the contract registrar through
            <code> onlyOwner</code>. Document status changes and ownership
            transfers emit events, leaving an immutable history on-chain.
            Authorized registrars can revoke a document with{" "}
            <code>revokeDocument</code> without deleting its record.
          </p>
        </Card>
      </div>

      <Card title="Deployed Contract">
        <div className="preview-list">
          <div className="preview-row">
            <span>Avalanche Fuji</span>
            <strong>Chain ID 43113</strong>
          </div>
          <div className="preview-row">
            <span>Contract address</span>
            <code className="mono">{CONTRACT_ADDRESS}</code>
          </div>
          <div className="preview-row">
            <span>Explorer</span>
            <a
              href={explorerAddressUrl(CONTRACT_ADDRESS)}
              target="_blank"
              rel="noopener noreferrer"
            >
              View on Snowtrace Fuji
            </a>
          </div>
        </div>
      </Card>
    </>
  );
}
