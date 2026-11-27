const EVM_ADDRESS_REGEX = /^0x[0-9a-fA-F]{40}$/;
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

export function validatePropertyId(value) {
  const trimmed = (value || "").trim();
  if (!trimmed) {
    return "Property ID is required.";
  }
  if (trimmed.length < 3 || trimmed.length > 64) {
    return "Property ID must be between 3 and 64 characters.";
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return "Use letters, numbers, hyphens, or underscores only.";
  }
  return "";
}

export function validateDocumentId(value) {
  const trimmed = (value || "").trim();
  if (!trimmed) {
    return "Document ID is required.";
  }
  if (trimmed.length < 3 || trimmed.length > 64) {
    return "Document ID must be between 3 and 64 characters.";
  }
  return "";
}

export function validateWalletAddress(value) {
  const trimmed = (value || "").trim();
  if (!trimmed) {
    return "Owner wallet address is required.";
  }
  if (!EVM_ADDRESS_REGEX.test(trimmed)) {
    return "Enter a valid 0x-prefixed 40-character hexadecimal address.";
  }
  if (trimmed.toLowerCase() === ZERO_ADDRESS) {
    return "Zero address is not permitted as a property owner.";
  }
  return "";
}
