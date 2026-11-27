import React, { useState } from "react";

export function HashDisplay({
  hash,
  isHashing = false,
  error = "",
  label = "Computed SHA-256 Digital Fingerprint",
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!hash || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  if (error) {
    return (
      <div className="notice notice-warning">
        <div className="notice-title">Unable to calculate SHA-256 hash</div>
        <div>{error}</div>
      </div>
    );
  }

  if (isHashing) {
    return (
      <div className="hash-box">
        <div className="hash-box-label">{label}</div>
        <div className="hash-value">Calculating SHA-256 locally in browser...</div>
      </div>
    );
  }

  if (!hash) {
    return null;
  }

  return (
    <div className="hash-box">
      <div className="hash-box-header">
        <span className="hash-box-label">{label}</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleCopy}
        >
          {copied ? "Copied" : "Copy Hash"}
        </button>
      </div>
      <div className="hash-value">{hash}</div>
    </div>
  );
}
