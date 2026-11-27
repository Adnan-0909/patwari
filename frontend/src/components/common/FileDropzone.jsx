import React, { useRef, useState } from "react";
import { formatFileSize } from "../../utils/hash";

export function FileDropzone({
  id = "document-file-input",
  file,
  onFileSelect,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(files) {
    if (!files || files.length === 0 || disabled) {
      return;
    }
    onFileSelect(files[0]);
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    handleFiles(event.dataTransfer.files);
  }

  return (
    <div
      className={`dropzone ${isDragging ? "is-dragging" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        className="dropzone-input"
        onChange={(event) => handleFiles(event.target.files)}
        disabled={disabled}
      />

      <p className="dropzone-title">
        Select a document or drag and drop it here
      </p>
      <p className="dropzone-sub">
        Processed strictly in your browser using the Web Crypto API. Files are
        never uploaded to a server.
      </p>

      <div style={{ marginTop: "12px" }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          {file ? "Choose Different File" : "Choose File"}
        </button>
      </div>

      {file && (
        <div className="file-summary">
          <div>
            <strong>{file.name}</strong>
            <span style={{ color: "var(--text-muted)", marginLeft: "8px" }}>
              ({formatFileSize(file.size)}
              {file.type ? ` · ${file.type}` : ""})
            </span>
          </div>
          <span className="badge">Local File Only</span>
        </div>
      )}
    </div>
  );
}
