import React, { useState } from "react";
import { Card } from "../components/common/Card";
import {
  getDocumentOnChain,
  getPropertyOnChain,
  friendlyError,
  STATUS_LABELS,
} from "../utils/contract";
import { validatePropertyId } from "../utils/validation";

const EMPTY_DOCUMENT_ID = `0x${"0".repeat(64)}`;

function getStatusBadgeClass(status) {
  if (status === 1) return "badge badge-emerald";
  if (status === 2 || status === 3) return "badge badge-amber";
  return "badge";
}

function formatRegisteredDate(timestamp) {
  return new Date(timestamp * 1000).toLocaleString();
}

export function OwnershipHistoryPage() {
  const [propertyId, setPropertyId] = useState("");
  const [propertyIdError, setPropertyIdError] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validatePropertyId(propertyId);
    setPropertyIdError(validationError);
    setLookupError("");
    setResult(null);

    if (validationError) return;

    setIsSearching(true);
    try {
      const property = await getPropertyOnChain(propertyId.trim());
      const document =
        property.currentDocumentId !== EMPTY_DOCUMENT_ID
          ? await getDocumentOnChain(property.currentDocumentId)
          : null;

      setResult({
        propertyId: propertyId.trim(),
        property,
        document,
      });
    } catch (error) {
      setLookupError(friendlyError(error));
    } finally {
      setIsSearching(false);
    }
  }

  function handlePropertyIdChange(event) {
    const value = event.target.value;
    setPropertyId(value);
    setResult(null);
    setLookupError("");
    if (propertyIdError) {
      setPropertyIdError(validatePropertyId(value));
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Property Lookup</h1>
          <p className="page-subtitle">
            Query live on-chain property ownership and current active deed
            fingerprint directly from Avalanche Fuji.
          </p>
        </div>
      </div>

      <Card title="Lookup Property Record">
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="lookup-property-id" className="form-label">
              Property ID
            </label>
            <input
              id="lookup-property-id"
              type="text"
              className={`form-input mono ${propertyIdError ? "is-error" : ""}`}
              placeholder="e.g., PLOT-01"
              value={propertyId}
              onChange={handlePropertyIdChange}
            />
            {propertyIdError && (
              <span className="form-error">{propertyIdError}</span>
            )}
          </div>
          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSearching}
            >
              {isSearching ? "Searching On-Chain..." : "Search On-Chain"}
            </button>
          </div>
          {lookupError && (
            <span className="form-error" role="alert">
              {lookupError}
            </span>
          )}
        </form>
      </Card>

      {result && (
        <Card
          title="Property Record"
          description="Live property and active deed data from Avalanche Fuji."
        >
          <div className="preview-list">
            <div className="preview-row">
              <span>Property ID</span>
              <strong className="mono">{result.propertyId}</strong>
            </div>
            <div className="preview-row">
              <span>Registered Owner Wallet</span>
              <strong className="mono">{result.property.propertyOwner}</strong>
            </div>
            <div className="preview-row">
              <span>Property Registered Date</span>
              <span>{formatRegisteredDate(result.property.registeredAt)}</span>
            </div>
            <div className="preview-row">
              <span>Active Document Status</span>
              {result.document ? (
                <span
                  className={getStatusBadgeClass(result.document.status)}
                >
                  {STATUS_LABELS[result.document.status] || "Unknown"}
                </span>
              ) : (
                <span>No active document</span>
              )}
            </div>
            <div className="preview-row">
              <span>Active Document SHA-256 Fingerprint</span>
              <strong className="mono">
                {result.document?.documentHash || "No active document"}
              </strong>
            </div>
          </div>
        </Card>
      )}
    </>
  );
}
