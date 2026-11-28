import React, { useRef, useState } from "react";
import { Card } from "../components/common/Card";
import { FileDropzone } from "../components/common/FileDropzone";
import { HashDisplay } from "../components/common/HashDisplay";
import {
  explorerTxUrl,
  friendlyError,
  registerDocumentOnChain,
  revokeDocumentOnChain,
  transferPropertyOwnershipOnChain,
} from "../utils/contract";
import { computeFileSha256 } from "../utils/hash";
import {
  validateDocumentId,
  validatePropertyId,
  validateWalletAddress,
} from "../utils/validation";

const ACTION_LABELS = {
  anchor: "Deed Anchored",
  transfer: "Ownership Transferred",
  revoke: "Document Revoked",
};

export function DocumentsPage() {
  const [propertyId, setPropertyId] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [newOwnerAddress, setNewOwnerAddress] = useState("");
  const [file, setFile] = useState(null);
  const [sha256Hash, setSha256Hash] = useState("");
  const [isHashing, setIsHashing] = useState(false);
  const [hashError, setHashError] = useState("");
  const [fileError, setFileError] = useState("");
  const [propertyError, setPropertyError] = useState("");
  const [documentError, setDocumentError] = useState("");
  const [ownerError, setOwnerError] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionResult, setActionResult] = useState(null);
  const submissionVersion = useRef(0);
  const hashVersion = useRef(0);

  async function handleFileSelect(nextFile) {
    const version = ++hashVersion.current;
    submissionVersion.current += 1;
    setFile(nextFile);
    setSha256Hash("");
    setHashError("");
    setFileError("");
    setSubmissionError("");
    setActionResult(null);
    setIsHashing(true);

    try {
      const digest = await computeFileSha256(nextFile);
      if (hashVersion.current === version) {
        setSha256Hash(digest);
      }
    } catch (error) {
      if (hashVersion.current === version) {
        setHashError(error.message || "Failed to compute SHA-256 hash.");
      }
    } finally {
      if (hashVersion.current === version) {
        setIsHashing(false);
      }
    }
  }

  function handlePropertyChange(event) {
    const value = event.target.value;
    submissionVersion.current += 1;
    setPropertyId(value);
    setSubmissionError("");
    setActionResult(null);
    if (propertyError) {
      setPropertyError(validatePropertyId(value));
    }
  }

  function handleDocumentChange(event) {
    const value = event.target.value;
    submissionVersion.current += 1;
    setDocumentId(value);
    setSubmissionError("");
    setActionResult(null);
    if (documentError) {
      setDocumentError(validateDocumentId(value));
    }
  }

  function handleOwnerChange(event) {
    const value = event.target.value;
    submissionVersion.current += 1;
    setNewOwnerAddress(value);
    setSubmissionError("");
    setActionResult(null);
    if (ownerError) {
      setOwnerError(validateWalletAddress(value));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const submitterValue = event.nativeEvent.submitter?.value;
    const action =
      submitterValue === "transfer" || submitterValue === "revoke"
        ? submitterValue
        : "anchor";
    const needsProperty = action !== "revoke";
    const needsFingerprint = action !== "revoke";
    const nextPropertyError = needsProperty
      ? validatePropertyId(propertyId)
      : "";
    const nextDocumentError = validateDocumentId(documentId);
    const nextOwnerError =
      action === "transfer" ? validateWalletAddress(newOwnerAddress) : "";

    setPropertyError(nextPropertyError);
    setDocumentError(nextDocumentError);
    setOwnerError(nextOwnerError);
    setFileError("");
    setSubmissionError("");
    setActionResult(null);

    if (needsFingerprint && !sha256Hash) {
      setFileError("Choose a document file first.");
    }
    if (
      nextPropertyError ||
      nextDocumentError ||
      nextOwnerError ||
      (needsFingerprint && !sha256Hash)
    ) {
      return;
    }

    const version = submissionVersion.current;
    setIsSubmitting(true);
    try {
      let txHash;
      if (action === "transfer") {
        txHash = await transferPropertyOwnershipOnChain(
          propertyId.trim(),
          newOwnerAddress.trim(),
          documentId.trim(),
          sha256Hash
        );
      } else if (action === "revoke") {
        txHash = await revokeDocumentOnChain(documentId.trim());
      } else {
        txHash = await registerDocumentOnChain(
          documentId.trim(),
          propertyId.trim(),
          sha256Hash
        );
      }

      if (submissionVersion.current === version) {
        setActionResult({
          action,
          propertyId: needsProperty ? propertyId.trim() : "",
          documentId: documentId.trim(),
          newOwnerAddress: action === "transfer" ? newOwnerAddress.trim() : "",
          sha256Hash: needsFingerprint ? sha256Hash : "",
          txHash,
        });
      }
    } catch (error) {
      if (submissionVersion.current === version) {
        setSubmissionError(friendlyError(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
      </div>

      <div className="two-col-grid single-column-form-grid">
        <Card title="Document Actions">
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="doc-property-input" className="form-label">
                Property ID
              </label>
              <input
                id="doc-property-input"
                type="text"
                className={`form-input mono ${propertyError ? "is-error" : ""}`}
                placeholder="HOSTEL9-ROOM56"
                value={propertyId}
                onChange={handlePropertyChange}
              />
              {propertyError && (
                <span className="form-error">{propertyError}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="doc-id-input" className="form-label">
                Document ID
              </label>
              <input
                id="doc-id-input"
                type="text"
                className={`form-input mono ${documentError ? "is-error" : ""}`}
                placeholder="HOSTEL9-ROOM56-DEED-01"
                value={documentId}
                onChange={handleDocumentChange}
              />
              {documentError && (
                <span className="form-error">{documentError}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="new-owner-address" className="form-label">
                New Owner Wallet (Transfer)
              </label>
              <input
                id="new-owner-address"
                type="text"
                className={`form-input mono ${ownerError ? "is-error" : ""}`}
                placeholder="0x..."
                value={newOwnerAddress}
                onChange={handleOwnerChange}
              />
              {ownerError && <span className="form-error">{ownerError}</span>}
            </div>

            <div className="form-field">
              <span className="form-label">Document File</span>
              <FileDropzone
                id="documents-file-input"
                file={file}
                onFileSelect={handleFileSelect}
                disabled={isHashing}
              />
              {fileError && <span className="form-error">{fileError}</span>}
            </div>

            <HashDisplay
              hash={sha256Hash}
              isHashing={isHashing}
              error={hashError}
            />

            <div className="form-actions">
              <button
                type="submit"
                name="action"
                value="anchor"
                className="btn btn-primary"
                disabled={isHashing || isSubmitting}
              >
                Anchor
              </button>
              <button
                type="submit"
                name="action"
                value="transfer"
                className="btn btn-secondary"
                disabled={isHashing || isSubmitting}
              >
                Transfer
              </button>
              <button
                type="submit"
                name="action"
                value="revoke"
                className="btn btn-secondary"
                disabled={isSubmitting}
              >
                Revoke
              </button>
            </div>
            {submissionError && (
              <span className="form-error" role="alert">
                {submissionError}
              </span>
            )}
          </form>
        </Card>

        {actionResult && (
          <Card title={ACTION_LABELS[actionResult.action]}>
            <div className="preview-list">
              {actionResult.propertyId && (
                <div className="preview-row">
                  <span>Property ID</span>
                  <strong className="mono">{actionResult.propertyId}</strong>
                </div>
              )}
              <div className="preview-row">
                <span>Document ID</span>
                <strong className="mono">{actionResult.documentId}</strong>
              </div>
              {actionResult.newOwnerAddress && (
                <div className="preview-row">
                  <span>New owner</span>
                  <strong className="mono">
                    {actionResult.newOwnerAddress}
                  </strong>
                </div>
              )}
              {actionResult.sha256Hash && (
                <div className="preview-row">
                  <span>SHA-256</span>
                  <strong className="mono">{actionResult.sha256Hash}</strong>
                </div>
              )}
              <div className="preview-row">
                <span>Transaction</span>
                <a
                  href={explorerTxUrl(actionResult.txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on Snowtrace
                </a>
              </div>
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
