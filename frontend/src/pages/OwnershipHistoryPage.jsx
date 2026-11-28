import React, { useEffect, useRef, useState } from "react";
import { Card } from "../components/common/Card";
import {
  explorerTxUrl,
  getDocumentOnChain,
  getOnChainHistory,
  getPropertyByBytes32,
  getPropertyOnChain,
  STATUS_LABELS,
} from "../utils/contract";
import { validatePropertyId } from "../utils/validation";

const EMPTY_DOCUMENT_ID = `0x${"0".repeat(64)}`;
const BYTES32_ID_REGEX = /^0x[\da-fA-F]{64}$/;

function getErrorMessage(error) {
  const message = error?.shortMessage || error?.reason || error?.message;
  return typeof message === "string" ? message : "An unknown RPC error occurred.";
}

function getStatusBadgeClass(status) {
  if (status === 1) return "badge badge-emerald";
  if (status === 2 || status === 3) return "badge badge-amber";
  return "badge";
}

function formatDateTime(timestamp) {
  return timestamp ? new Date(timestamp * 1000).toLocaleString() : "—";
}

function shortenHex(value) {
  if (!value) return "—";
  return value.length > 18
    ? `${value.slice(0, 8)}…${value.slice(-4)}`
    : value;
}

function formatRegistryId(value) {
  if (!value) return "—";
  return BYTES32_ID_REGEX.test(value) ? shortenHex(value) : value;
}

function shortenAddress(address) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function CopyableAddress({ address }) {
  const [copyStatus, setCopyStatus] = useState("");

  async function handleCopy() {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard access is unavailable.");
      }
      await navigator.clipboard.writeText(address);
      setCopyStatus("Address copied.");
    } catch (error) {
      setCopyStatus(
        error instanceof Error
          ? `Copy failed: ${error.message}`
          : "Unable to copy address."
      );
    }
  }

  if (!address) return <span>—</span>;

  return (
    <>
      <button
        type="button"
        className="history-address"
        onClick={handleCopy}
        title={`Copy ${address}`}
        aria-label={`Copy address ${address}`}
      >
        {shortenAddress(address)}
      </button>
      <span className="sr-only" role="status">
        {copyStatus}
      </span>
    </>
  );
}

function OwnerAddresses({ event }) {
  if (event.fromAddress && event.toAddress) {
    return (
      <span className="history-owner-flow">
        <CopyableAddress address={event.fromAddress} />
        <span aria-hidden="true">→</span>
        <CopyableAddress address={event.toAddress} />
      </span>
    );
  }

  return <CopyableAddress address={event.toAddress || event.ownerAddress} />;
}

export function OwnershipHistoryPage() {
  const [propertyId, setPropertyId] = useState("");
  const [propertyIdError, setPropertyIdError] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState(null);
  const [historyError, setHistoryError] = useState("");
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const historyRequestVersion = useRef(0);

  async function refreshHistory() {
    const requestVersion = ++historyRequestVersion.current;
    setIsLoadingHistory(true);
    setHistoryError("");
    try {
      const nextHistory = await getOnChainHistory();
      if (historyRequestVersion.current === requestVersion) {
        setHistory(nextHistory);
        setSelectedProperty((current) =>
          current
            ? nextHistory.properties.find(
                (property) =>
                  property.propertyIdHash.toLowerCase() ===
                  current.propertyIdHash.toLowerCase()
              ) || null
            : null
        );
      }
    } catch (error) {
      if (historyRequestVersion.current === requestVersion) {
        setHistoryError(getErrorMessage(error));
      }
    } finally {
      if (historyRequestVersion.current === requestVersion) {
        setIsLoadingHistory(false);
      }
    }
  }

  useEffect(() => {
    void refreshHistory();
    return () => {
      historyRequestVersion.current += 1;
    };
  }, []);

  async function searchProperty(value) {
    const searchValue = value.trim();
    const isBytes32Id = BYTES32_ID_REGEX.test(searchValue);
    const validationError = isBytes32Id
      ? ""
      : validatePropertyId(searchValue);
    setPropertyIdError(validationError);
    setLookupError("");
    setResult(null);

    if (validationError) return;

    setIsSearching(true);
    try {
      const property = isBytes32Id
        ? await getPropertyByBytes32(searchValue)
        : await getPropertyOnChain(searchValue);
      const document =
        property.currentDocumentId.toLowerCase() !== EMPTY_DOCUMENT_ID
          ? await getDocumentOnChain(property.currentDocumentId)
          : null;

      setResult({
        propertyId: searchValue,
        property,
        document,
      });
    } catch (error) {
      setLookupError(getErrorMessage(error));
    } finally {
      setIsSearching(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    void searchProperty(propertyId);
  }

  function handlePropertyIdChange(event) {
    const value = event.target.value;
    setPropertyId(value);
    setLookupError("");
    if (propertyIdError) {
      setPropertyIdError(
        BYTES32_ID_REGEX.test(value.trim()) ? "" : validatePropertyId(value)
      );
    }
  }

  function handleInspectProperty(property) {
    setPropertyId(property.propertyId);
    setPropertyIdError("");
    setLookupError("");
    setResult(null);
    setSelectedProperty(property);
    void searchProperty(property.propertyId);
  }

  const ledger = history?.ledger || [];
  const properties = history?.properties || [];
  const propertiesById = new Map(
    properties.map((property) => [
      property.propertyIdHash.toLowerCase(),
      property,
    ])
  );
  const transferCount = ledger.filter(
    (event) => event.name === "PropertyOwnershipTransferred"
  ).length;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Property Lookup</h1>
      </div>

      <Card title="Property Lookup">
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="lookup-property-id" className="form-label">
              Property ID
            </label>
            <input
              id="lookup-property-id"
              type="text"
              className={`form-input mono ${propertyIdError ? "is-error" : ""}`}
              placeholder="HOSTEL9-ROOM56"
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

      <Card
        title="All On-Chain Registry & Transfer History"
        className="history-ledger-card"
        badge={
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void refreshHistory()}
            disabled={isLoadingHistory}
          >
            {isLoadingHistory ? "Loading…" : "Refresh"}
          </button>
        }
      >
        {historyError && (
          <div className="history-error" role="alert">
            <span>{historyError}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void refreshHistory()}
              disabled={isLoadingHistory}
            >
              Retry
            </button>
          </div>
        )}

        {isLoadingHistory && (
          <p className="history-state" role="status">
            Loading registry events from Avalanche Fuji…
          </p>
        )}

        {history && (
          <>
            <div className="registry-summary-strip">
              <div className="registry-summary-item">
                <span>Total Registered Properties</span>
                <strong>{properties.length}</strong>
              </div>
              <div className="registry-summary-item">
                <span>Total Transfers</span>
                <strong>{transferCount}</strong>
              </div>
            </div>

            {selectedProperty && (
              <Card
                title={`Property Timeline · ${formatRegistryId(selectedProperty.propertyId)}`}
                className="property-timeline-card"
              >
                <div className="property-current-state">
                  <span>
                    Current owner:{" "}
                    <CopyableAddress address={selectedProperty.currentOwner} />
                  </span>
                  <span>
                    Current document:{" "}
                    {formatRegistryId(selectedProperty.currentDocumentId)}
                  </span>
                  <span>
                    Registered {formatDateTime(selectedProperty.registeredAt)}
                    {" · "}Block {selectedProperty.registeredAtBlock || "—"}
                  </span>
                </div>
                <div className="timeline property-timeline">
                  {selectedProperty.events.map((event) => (
                    <div
                      className="timeline-item"
                      key={`${event.transactionHash}-${event.logIndex}`}
                    >
                      <div className="timeline-marker">
                        <span className="timeline-dot" />
                      </div>
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <strong>{event.status}</strong>
                          <span>
                            Block {event.blockNumber} ·{" "}
                            {formatDateTime(event.timestamp)}
                          </span>
                        </div>
                        <div className="preview-list">
                          <div className="preview-row">
                            <span>Owner / From → To</span>
                            <OwnerAddresses event={event} />
                          </div>
                          {event.documentId && (
                            <div className="preview-row">
                              <span>Document ID</span>
                              <code title={event.documentId}>
                                {formatRegistryId(event.documentId)}
                              </code>
                            </div>
                          )}
                          <div className="preview-row">
                            <span>Transaction</span>
                            <a
                              href={explorerTxUrl(event.transactionHash)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Snowtrace
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {ledger.length > 0 ? (
              <div className="table-wrap history-table-wrap">
                <table className="data-table history-table">
                  <thead>
                    <tr>
                      <th>Event / Status</th>
                      <th>Property ID</th>
                      <th>Owner / From → To</th>
                      <th>Document ID</th>
                      <th>Block / Timestamp</th>
                      <th>Snowtrace Tx</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledger.map((event) => {
                      const property = propertiesById.get(
                        event.propertyIdHash.toLowerCase()
                      );
                      return (
                        <tr
                          key={`${event.transactionHash}-${event.logIndex}`}
                        >
                          <td>
                            <span className="history-event-status">
                              {event.status}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="history-property-button"
                              onClick={() =>
                                property && handleInspectProperty(property)
                              }
                              title={`Inspect ${event.propertyId}`}
                            >
                              {formatRegistryId(event.propertyId)}
                            </button>
                          </td>
                          <td>
                            <OwnerAddresses event={event} />
                          </td>
                          <td>
                            <code title={event.documentId || undefined}>
                              {formatRegistryId(event.documentId)}
                            </code>
                          </td>
                          <td>
                            <span className="history-event-block">
                              {event.blockNumber}
                            </span>
                            <time>
                              {formatDateTime(event.timestamp)}
                            </time>
                          </td>
                          <td>
                            <a
                              href={explorerTxUrl(event.transactionHash)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              !isLoadingHistory && (
                <p className="history-state">
                  No registry events found since deployment.
                </p>
              )
            )}
          </>
        )}
      </Card>

      {result && (
        <Card title="Property Record">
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
              <span>{formatDateTime(result.property.registeredAt)}</span>
            </div>
            <div className="preview-row">
              <span>Active Document Status</span>
              {result.document ? (
                <span className={getStatusBadgeClass(result.document.status)}>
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
