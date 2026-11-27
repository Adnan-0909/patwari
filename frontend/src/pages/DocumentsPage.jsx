import React, { useRef, useState } from "react";
import { Card } from "../components/common/Card";
import { FileDropzone } from "../components/common/FileDropzone";
import { HashDisplay } from "../components/common/HashDisplay";
import { NoticeBanner } from "../components/common/NoticeBanner";
import {
  explorerTxUrl,
  friendlyError,
  registerDocumentOnChain,
} from "../utils/contract";
import { computeFileSha256 } from "../utils/hash";
import {
  validateDocumentId,
  validatePropertyId,
} from "../utils/validation";

export function DocumentsPage() {
  const [propertyId, setPropertyId] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [file, setFile] = useState(null);
  const [sha256Hash, setSha256Hash] = useState("");
  const [isHashing, setIsHashing] = useState(false);
  const [hashError, setHashError] = useState("");
  const [propertyError, setPropertyError] = useState("");
  const [documentError, setDocumentError] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [registrationResult, setRegistrationResult] = useState(null);
  const submissionVersion = useRef(0);

  async function handleFileSelect(nextFile) {
    submissionVersion.current += 1;
    setFile(nextFile);
    setSha256Hash("");
    setHashError("");
    setSubmissionError("");
    setRegistrationResult(null);
    setIsHashing(true);

    try {
      const digest = await computeFileSha256(nextFile);
      setSha256Hash(digest);
    } catch (error) {
      setHashError(error.message || "Failed to compute SHA-256 hash.");
    } finally {
      setIsHashing(false);
    }
  }

  function handlePropertyChange(event) {
    const value = event.target.value;
    submissionVersion.current += 1;
    setPropertyId(value);
    setSubmissionError("");
    setRegistrationResult(null);
    if (propertyError) {
      setPropertyError(validatePropertyId(value));
    }
  }

  function handleDocumentChange(event) {
    const value = event.target.value;
    submissionVersion.current += 1;
    setDocumentId(value);
    setSubmissionError("");
    setRegistrationResult(null);
    if (documentError) {
      setDocumentError(validateDocumentId(value));
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    const nextPropertyError = validatePropertyId(propertyId);
    const nextDocumentError = validateDocumentId(documentId);
    setPropertyError(nextPropertyError);
    setDocumentError(nextDocumentError);
    setSubmissionError("");
    setRegistrationResult(null);

    if (nextPropertyError || nextDocumentError || !sha256Hash) {
      return;
    }

    const version = submissionVersion.current;
    setIsRegistering(true);
    try {
      const txHash = await registerDocumentOnChain(
        documentId.trim(),
        propertyId.trim(),
        sha256Hash
      );
      if (submissionVersion.current === version) {
        setRegistrationResult({
          propertyId: propertyId.trim(),
          documentId: documentId.trim(),
          sha256Hash,
          txHash,
        });
      }
    } catch (error) {
      if (submissionVersion.current === version) {
        setSubmissionError(friendlyError(error));
      }
    } finally {
      setIsRegistering(false);
    }
  }

  function handleClear() {
    submissionVersion.current += 1;
    setFile(null);
    setSha256Hash("");
    setHashError("");
    setSubmissionError("");
    setRegistrationResult(null);
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Documents</h1>
          <p className="page-subtitle">
            Compute a document fingerprint locally, then record it on the
            Avalanche Fuji blockchain.
          </p>
        </div>
        <span className="badge badge-blue">Live · Fuji Testnet</span>
      </div>

      <div className="two-col-grid">
        <Card
          title="Prepare Document Fingerprint"
          description="Enter the property and document IDs, then choose a file to generate its SHA-256 digest."
        >
          <form className="form-stack" onSubmit={handleRegister} noValidate>
            <div className="form-field">
              <label htmlFor="doc-property-input" className="form-label">
                Property ID
              </label>
              <input
                id="doc-property-input"
                type="text"
                className={`form-input mono ${propertyError ? "is-error" : ""}`}
                placeholder="e.g. DEMO-PLOT-104"
                value={propertyId}
                onChange={handlePropertyChange}
              />
              {propertyError ? (
                <span className="form-error">{propertyError}</span>
              ) : (
                <span className="form-hint">
                  3–64 characters: letters, numbers, hyphens, or underscores.
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="doc-id-input" className="form-label">
                New Document ID
              </label>
              <input
                id="doc-id-input"
                type="text"
                className={`form-input mono ${documentError ? "is-error" : ""}`}
                placeholder="e.g. DEED-2026-001"
                value={documentId}
                onChange={handleDocumentChange}
              />
              {documentError ? (
                <span className="form-error">{documentError}</span>
              ) : (
                <span className="form-hint">
                  Pick a unique ID. You will need it later to verify the
                  document.
                </span>
              )}
            </div>

            <div className="form-field">
              <span className="form-label">Document File</span>
              <FileDropzone
                id="documents-file-input"
                file={file}
                onFileSelect={handleFileSelect}
                disabled={isHashing}
              />
            </div>

            <HashDisplay
              hash={sha256Hash}
              isHashing={isHashing}
              error={hashError}
            />

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!sha256Hash || isRegistering}
              >
                {isRegistering
                  ? "Waiting for MetaMask and confirmation..."
                  : "Register Document On-Chain"}
              </button>
              {sha256Hash && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleClear}
                >
                  Clear Document
                </button>
              )}
            </div>
          </form>

          {submissionError && (
            <span className="form-error" role="alert">
              {submissionError}
            </span>
          )}
        </Card>

        <div className="form-stack">
          <Card
            title="What is a SHA-256 Digital Fingerprint?"
            description="How PATWARI protects document privacy and integrity."
          >
            <div className="form-stack" style={{ fontSize: "13.5px", color: "var(--text-secondary)" }}>
              <p>
                A <strong>SHA-256 hash</strong> is a unique 64-character
                cryptographic fingerprint derived from the exact bytes of your
                document. Changing even a single word, timestamp, or pixel
                produces a completely different hash.
              </p>
              <p>
                In PATWARI, the hash is calculated <strong>locally in your browser</strong>{" "}
                using the standard Web Crypto API. Your document is never
                uploaded to a server; only its fingerprint is recorded on the
                blockchain.
              </p>
            </div>
          </Card>

          {registrationResult && (
            <Card
              title="Document Registered"
              description="The document fingerprint was recorded on Fuji Testnet."
              badge={<span className="badge badge-blue">Confirmed</span>}
            >
              <div className="preview-list">
                <div className="preview-row">
                  <span>Property ID</span>
                  <strong className="mono">{registrationResult.propertyId}</strong>
                </div>
                <div className="preview-row">
                  <span>Document ID</span>
                  <strong className="mono">{registrationResult.documentId}</strong>
                </div>
                <div className="preview-row">
                  <span>SHA-256 Hash</span>
                  <strong className="mono">{registrationResult.sha256Hash}</strong>
                </div>
                <div className="preview-row">
                  <span>Transaction</span>
                  <a
                    href={explorerTxUrl(registrationResult.txHash)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View on explorer
                  </a>
                </div>
              </div>
            </Card>
          )}

          <NoticeBanner variant="warning" title="Document registration">
            Registering a new document for a property marks the previous one as
            superseded. Only the registrar wallet can register documents.
          </NoticeBanner>
        </div>
      </div>
    </>
  );
}
