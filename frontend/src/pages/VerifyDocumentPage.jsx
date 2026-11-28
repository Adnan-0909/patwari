import React, { useRef, useState } from "react";
import { Card } from "../components/common/Card";
import { FileDropzone } from "../components/common/FileDropzone";
import { HashDisplay } from "../components/common/HashDisplay";
import {
  friendlyError,
  STATUS_LABELS,
  verifyDocumentOnChain,
} from "../utils/contract";
import { computeFileSha256 } from "../utils/hash";
import { validateDocumentId } from "../utils/validation";

export function VerifyDocumentPage() {
  const [documentId, setDocumentId] = useState("");
  const [documentIdError, setDocumentIdError] = useState("");
  const [file, setFile] = useState(null);
  const [sha256Hash, setSha256Hash] = useState("");
  const [isHashing, setIsHashing] = useState(false);
  const [hashError, setHashError] = useState("");
  const [fileError, setFileError] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const [verificationResult, setVerificationResult] = useState(null);
  const submissionVersion = useRef(0);

  function handleDocumentIdChange(event) {
    const val = event.target.value;
    submissionVersion.current += 1;
    setDocumentId(val);
    setVerificationResult(null);
    setVerificationError("");
    if (documentIdError) {
      setDocumentIdError(validateDocumentId(val));
    }
  }

  async function handleFileSelect(nextFile) {
    submissionVersion.current += 1;
    setFile(nextFile);
    setFileError("");
    setSha256Hash("");
    setHashError("");
    setVerificationResult(null);
    setVerificationError("");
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

  async function handleSubmit(event) {
    event.preventDefault();

    const idError = validateDocumentId(documentId);
    const missingFileError = !file ? "Please select a document file to hash." : "";

    setDocumentIdError(idError);
    setFileError(missingFileError);
    setVerificationResult(null);
    setVerificationError("");

    if (idError || missingFileError || !sha256Hash) {
      return;
    }

    const version = submissionVersion.current;
    setIsChecking(true);
    try {
      const result = await verifyDocumentOnChain(documentId.trim(), sha256Hash);
      if (submissionVersion.current === version) {
        setVerificationResult({
          documentId: documentId.trim(),
          sha256Hash,
          ...result,
        });
      }
    } catch (error) {
      if (submissionVersion.current === version) {
        setVerificationError(friendlyError(error));
      }
    } finally {
      setIsChecking(false);
    }
  }

  function handleReset() {
    submissionVersion.current += 1;
    setDocumentId("");
    setDocumentIdError("");
    setFile(null);
    setFileError("");
    setSha256Hash("");
    setHashError("");
    setVerificationResult(null);
    setVerificationError("");
  }

  function getVerdict(result) {
    if (result.status === 0) {
      return {
        title: "Document ID not found",
        detail:
          "Nothing is registered under this Document ID on the blockchain.",
      };
    }
    if (!result.hashMatches) {
      return {
        title: "No match: possible forgery or edited file",
        detail:
          "This file's fingerprint is different from the one registered on-chain.",
      };
    }
    if (result.status === 1) {
      return {
        title: "Authentic: matches the current registered document",
      };
    }
    if (result.status === 2) {
      return {
        title: "Matches, but this version is superseded",
        detail: "A newer document has been registered for this property.",
      };
    }
    if (result.status === 3) {
      return {
        title: "Matches, but this document was revoked",
      };
    }
    return {
      title: "Document status is unknown",
    };
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Verify Document</h1>
        </div>
        <span className="badge badge-blue">Live · Fuji Testnet</span>
      </div>

      <div className="two-col-grid single-column-form-grid">
        <Card title="Document Verification">
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="verify-doc-id" className="form-label">
                Registered Document ID
              </label>
              <input
                id="verify-doc-id"
                type="text"
                className={`form-input mono ${documentIdError ? "is-error" : ""}`}
                placeholder="HOSTEL9-ROOM56-DEED-01"
                value={documentId}
                onChange={handleDocumentIdChange}
              />
              {documentIdError ? (
                <span className="form-error">{documentIdError}</span>
              ) : null}
            </div>

            <div className="form-field">
              <span className="form-label">Local Document to Inspect</span>
              <FileDropzone
                id="verify-file-input"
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
              label="Local File SHA-256 Fingerprint"
            />

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isHashing || isChecking || !sha256Hash}
              >
                {isChecking ? "Checking the blockchain..." : "Verify Document"}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
            {verificationError && (
              <span className="form-error" role="alert">
                {verificationError}
              </span>
            )}
          </form>
        </Card>

        <div className="form-stack">
          {verificationResult && (() => {
            const verdict = getVerdict(verificationResult);
            return (
            <Card
              title="Verification Result"
            >
              <div className="verification-result" role="status">
                <strong>{verdict.title}</strong>
                {verdict.detail && <div>{verdict.detail}</div>}
              </div>
              <div className="preview-list">
                <div className="preview-row">
                  <span>Document ID</span>
                  <strong className="mono">
                    {verificationResult.documentId}
                  </strong>
                </div>
                <div className="preview-row">
                  <span>Status</span>
                  <span>
                    {STATUS_LABELS[verificationResult.status] || "Unknown"}
                  </span>
                </div>
                <div className="preview-row">
                  <span>File SHA-256</span>
                  <strong className="mono">
                    {verificationResult.sha256Hash}
                  </strong>
                </div>
              </div>
            </Card>
            );
          })()}
        </div>
      </div>
    </>
  );
}
