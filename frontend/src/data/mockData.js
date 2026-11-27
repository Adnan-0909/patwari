// Demonstration-only mock data. Not real property records or personal information.

export const DEMO_METRICS = {
  totalProperties: 12,
  registeredDocuments: 28,
  recentActivityCount: 6,
};

export const DEMO_PROPERTIES = [
  {
    id: "DEMO-PLOT-101",
    label: "DEMO-PLOT-101 — Sample Commercial Parcel A",
    ownerAddress: "0x1111000000000000000000000000000000000101",
  },
  {
    id: "DEMO-PLOT-102",
    label: "DEMO-PLOT-102 — Sample Residential Unit B",
    ownerAddress: "0x2222000000000000000000000000000000000102",
  },
  {
    id: "DEMO-PLOT-103",
    label: "DEMO-PLOT-103 — Sample Agricultural Lot C",
    ownerAddress: "0x3333000000000000000000000000000000000103",
  },
];

export const DEMO_RECENT_ACTIVITY = [
  {
    id: "ACT-001",
    eventType: "Ownership Transferred",
    propertyId: "DEMO-PLOT-101",
    documentId: "DEMO-DOC-101-V2",
    actorAddress: "0x1111...0101",
    status: "Current",
    timestamp: "2026-11-24 14:20 UTC",
  },
  {
    id: "ACT-002",
    eventType: "Document Registered",
    propertyId: "DEMO-PLOT-102",
    documentId: "DEMO-DOC-102-V1",
    actorAddress: "0x2222...0102",
    status: "Current",
    timestamp: "2026-11-23 09:45 UTC",
  },
  {
    id: "ACT-003",
    eventType: "Document Superseded",
    propertyId: "DEMO-PLOT-101",
    documentId: "DEMO-DOC-101-V1",
    actorAddress: "0x1111...0101",
    status: "Superseded",
    timestamp: "2026-11-24 14:20 UTC",
  },
  {
    id: "ACT-004",
    eventType: "Document Revoked",
    propertyId: "DEMO-PLOT-103",
    documentId: "DEMO-DOC-103-V1",
    actorAddress: "0x3333...0103",
    status: "Revoked",
    timestamp: "2026-11-20 16:10 UTC",
  },
  {
    id: "ACT-005",
    eventType: "Property Registered",
    propertyId: "DEMO-PLOT-103",
    documentId: "—",
    actorAddress: "0x3333...0103",
    status: "Registered",
    timestamp: "2026-11-18 11:05 UTC",
  },
];

export const DEMO_OWNERSHIP_HISTORY = [
  {
    id: "HIST-01",
    propertyId: "DEMO-PLOT-101",
    action: "Ownership Transferred",
    previousOwner: "0x00000000000000000000000000000000000000A1",
    newOwner: "0x1111000000000000000000000000000000000101",
    documentId: "DEMO-DOC-101-V2",
    documentStatus: "Current",
    timestamp: "2026-11-24 14:20 UTC",
    notes: "Mock transfer record showing atomic document supersession.",
  },
  {
    id: "HIST-02",
    propertyId: "DEMO-PLOT-101",
    action: "Initial Deed Registered",
    previousOwner: "—",
    newOwner: "0x00000000000000000000000000000000000000A1",
    documentId: "DEMO-DOC-101-V1",
    documentStatus: "Superseded",
    timestamp: "2026-11-12 08:30 UTC",
    notes: "Mock initial title fingerprint superseded by DEMO-DOC-101-V2.",
  },
  {
    id: "HIST-03",
    propertyId: "DEMO-PLOT-102",
    action: "Initial Deed Registered",
    previousOwner: "—",
    newOwner: "0x2222000000000000000000000000000000000102",
    documentId: "DEMO-DOC-102-V1",
    documentStatus: "Current",
    timestamp: "2026-11-23 09:45 UTC",
    notes: "Mock active document record for demonstration parcel.",
  },
  {
    id: "HIST-04",
    propertyId: "DEMO-PLOT-103",
    action: "Document Revoked",
    previousOwner: "—",
    newOwner: "0x3333000000000000000000000000000000000103",
    documentId: "DEMO-DOC-103-V1",
    documentStatus: "Revoked",
    timestamp: "2026-11-20 16:10 UTC",
    notes: "Mock revocation event; property remains registered pending new deed.",
  },
  {
    id: "HIST-05",
    propertyId: "DEMO-PLOT-103",
    action: "Property Registered",
    previousOwner: "—",
    newOwner: "0x3333000000000000000000000000000000000103",
    documentId: "—",
    documentStatus: "None",
    timestamp: "2026-11-18 11:05 UTC",
    notes: "Mock initial property registration prior to document issuance.",
  },
];
