import React, { useRef, useState } from "react";
import { Card } from "../components/common/Card";
import {
  explorerTxUrl,
  friendlyError,
  registerPropertyOnChain,
} from "../utils/contract";
import { validatePropertyId, validateWalletAddress } from "../utils/validation";

export function RegisterPropertyPage() {
  const [propertyId, setPropertyId] = useState("");
  const [ownerAddress, setOwnerAddress] = useState("");
  const [errors, setErrors] = useState({ propertyId: "", ownerAddress: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [registrationResult, setRegistrationResult] = useState(null);
  const submissionVersion = useRef(0);

  function handlePropertyIdChange(event) {
    const value = event.target.value;
    setPropertyId(value);
    submissionVersion.current += 1;
    setRegistrationResult(null);
    setSubmissionError("");
    if (errors.propertyId) {
      setErrors((prev) => ({ ...prev, propertyId: validatePropertyId(value) }));
    }
  }

  function handleOwnerAddressChange(event) {
    const value = event.target.value;
    setOwnerAddress(value);
    submissionVersion.current += 1;
    setRegistrationResult(null);
    setSubmissionError("");
    if (errors.ownerAddress) {
      setErrors((prev) => ({
        ...prev,
        ownerAddress: validateWalletAddress(value),
      }));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const propertyIdError = validatePropertyId(propertyId);
    const ownerAddressError = validateWalletAddress(ownerAddress);

    setErrors({
      propertyId: propertyIdError,
      ownerAddress: ownerAddressError,
    });

    setRegistrationResult(null);
    setSubmissionError("");
    if (propertyIdError || ownerAddressError) {
      return;
    }

    const version = submissionVersion.current;
    setIsSubmitting(true);
    try {
      const txHash = await registerPropertyOnChain(
        propertyId.trim(),
        ownerAddress.trim()
      );
      if (submissionVersion.current === version) {
        setRegistrationResult({
          propertyId: propertyId.trim(),
          ownerAddress: ownerAddress.trim(),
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

  function handleReset() {
    submissionVersion.current += 1;
    setPropertyId("");
    setOwnerAddress("");
    setErrors({ propertyId: "", ownerAddress: "" });
    setRegistrationResult(null);
    setSubmissionError("");
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Register Property</h1>
        </div>
        <span className="badge badge-amber">Live · Fuji Testnet</span>
      </div>

      <div className="two-col-grid single-column-form-grid">
        <Card title="Property Registration">
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="property-id-input" className="form-label">
                Property ID
              </label>
              <input
                id="property-id-input"
                type="text"
                className={`form-input mono ${errors.propertyId ? "is-error" : ""}`}
                placeholder="HOSTEL9-ROOM56"
                value={propertyId}
                onChange={handlePropertyIdChange}
              />
              {errors.propertyId ? (
                <span className="form-error">{errors.propertyId}</span>
              ) : null}
            </div>

            <div className="form-field">
              <label htmlFor="owner-address-input" className="form-label">
                Initial Owner Wallet Address
              </label>
              <input
                id="owner-address-input"
                type="text"
                className={`form-input mono ${errors.ownerAddress ? "is-error" : ""}`}
                placeholder="0x…"
                value={ownerAddress}
                onChange={handleOwnerAddressChange}
              />
              {errors.ownerAddress ? (
                <span className="form-error">{errors.ownerAddress}</span>
              ) : null}
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Waiting for MetaMask and confirmation..."
                  : "Register Property"}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleReset}
              >
                Clear Form
              </button>
            </div>
          </form>
          {submissionError && (
            <span className="form-error" role="alert">
              {submissionError}
            </span>
          )}
        </Card>

        <div className="form-stack">
          {registrationResult && (
            <Card
              title="Property Registered"
              badge={<span className="badge badge-blue">Confirmed</span>}
            >
              <div className="preview-list">
                <div className="preview-row">
                  <span>Property ID</span>
                  <strong className="mono">{registrationResult.propertyId}</strong>
                </div>
                <div className="preview-row">
                  <span>Initial Owner</span>
                  <strong className="mono">{registrationResult.ownerAddress}</strong>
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
        </div>
      </div>
    </>
  );
}
