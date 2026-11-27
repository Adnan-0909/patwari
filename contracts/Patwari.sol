// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title Patwari - Simple Property and Document Registry
/// @notice Allows the contract owner (administrator) to register properties and versioned document hashes, and lets anyone look up or verify them.
contract Patwari {
    address public owner;

    uint8 public constant STATUS_CURRENT = 1;
    uint8 public constant STATUS_SUPERSEDED = 2;
    uint8 public constant STATUS_REVOKED = 3;

    struct Property {
        bytes32 id;
        address propertyOwner;
        bytes32 currentDocumentId;
        uint256 registeredAt;
        bool exists;
    }

    struct Document {
        bytes32 documentId;
        bytes32 propertyId;
        bytes32 documentHash;
        uint256 registeredAt;
        uint8 status;
        bool exists;
    }

    mapping(bytes32 => Property) private properties;
    mapping(bytes32 => Document) private documents;
    mapping(bytes32 => bool) private registeredHashes;

    event PropertyRegistered(bytes32 indexed propertyId, address indexed propertyOwner);
    event DocumentRegistered(bytes32 indexed documentId, bytes32 indexed propertyId, bytes32 documentHash);
    event DocumentSuperseded(bytes32 indexed documentId, bytes32 indexed propertyId, bytes32 indexed newDocumentId);
    event DocumentRevoked(bytes32 indexed documentId, bytes32 indexed propertyId);
    event PropertyOwnershipTransferred(
        bytes32 indexed propertyId,
        address indexed previousOwner,
        address indexed newOwner,
        bytes32 newDocumentId
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only the owner can perform this action");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /// @notice Registers a new property. Only callable by the contract owner.
    /// @param propertyId Unique identifier for the property.
    /// @param propertyOwner Address of the person who owns the property.
    function registerProperty(bytes32 propertyId, address propertyOwner) external onlyOwner {
        require(propertyId != bytes32(0), "Property ID cannot be zero");
        require(propertyOwner != address(0), "Property owner cannot be zero address");
        require(!properties[propertyId].exists, "Property ID already registered");

        properties[propertyId] = Property({
            id: propertyId,
            propertyOwner: propertyOwner,
            currentDocumentId: bytes32(0),
            registeredAt: block.timestamp,
            exists: true
        });

        emit PropertyRegistered(propertyId, propertyOwner);
    }

    /// @notice Retrieves registered property information. Anyone can call this.
    /// @param propertyId Unique identifier of the property to look up.
    /// @return id The property's unique ID.
    /// @return propertyOwner The property's owner address.
    /// @return currentDocumentId The ID of the property's current active document (bytes32(0) if none).
    /// @return registeredAt Timestamp when the property was registered.
    function getProperty(bytes32 propertyId)
        external
        view
        returns (
            bytes32 id,
            address propertyOwner,
            bytes32 currentDocumentId,
            uint256 registeredAt
        )
    {
        require(properties[propertyId].exists, "Property not found");
        Property memory prop = properties[propertyId];
        return (prop.id, prop.propertyOwner, prop.currentDocumentId, prop.registeredAt);
    }

    /// @notice Registers a new document for an existing property, superseding any prior current document.
    /// @param documentId Unique identifier for the document.
    /// @param propertyId ID of the property this document belongs to.
    /// @param documentHash Cryptographic hash of the document (e.g., SHA-256).
    function registerDocument(
        bytes32 documentId,
        bytes32 propertyId,
        bytes32 documentHash
    ) external onlyOwner {
        require(properties[propertyId].exists, "Property not found");
        _registerNewDocument(documentId, propertyId, documentHash);
    }

    /// @notice Transfers property ownership and atomically registers the new supporting document.
    /// @param propertyId ID of the existing property to transfer.
    /// @param newPropertyOwner Address of the new property owner.
    /// @param newDocumentId Unique identifier for the new ownership document.
    /// @param newDocumentHash Cryptographic hash of the new ownership document.
    function transferPropertyOwnership(
        bytes32 propertyId,
        address newPropertyOwner,
        bytes32 newDocumentId,
        bytes32 newDocumentHash
    ) external onlyOwner {
        require(properties[propertyId].exists, "Property not found");
        require(newPropertyOwner != address(0), "New property owner cannot be zero address");

        address previousOwner = properties[propertyId].propertyOwner;
        require(newPropertyOwner != previousOwner, "New owner must be different from current owner");

        _registerNewDocument(newDocumentId, propertyId, newDocumentHash);

        properties[propertyId].propertyOwner = newPropertyOwner;

        emit PropertyOwnershipTransferred(
            propertyId,
            previousOwner,
            newPropertyOwner,
            newDocumentId
        );
    }

    /// @dev Validates and registers a new document, superseding any existing current document.
    function _registerNewDocument(
        bytes32 documentId,
        bytes32 propertyId,
        bytes32 documentHash
    ) private {
        require(documentId != bytes32(0), "Document ID cannot be zero");
        require(!documents[documentId].exists, "Document ID already registered");
        require(documentHash != bytes32(0), "Document hash cannot be zero");
        require(!registeredHashes[documentHash], "Document hash already registered");

        bytes32 previousDocumentId = properties[propertyId].currentDocumentId;
        if (previousDocumentId != bytes32(0)) {
            documents[previousDocumentId].status = STATUS_SUPERSEDED;
            emit DocumentSuperseded(previousDocumentId, propertyId, documentId);
        }

        documents[documentId] = Document({
            documentId: documentId,
            propertyId: propertyId,
            documentHash: documentHash,
            registeredAt: block.timestamp,
            status: STATUS_CURRENT,
            exists: true
        });

        properties[propertyId].currentDocumentId = documentId;

        registeredHashes[documentHash] = true;
        emit DocumentRegistered(documentId, propertyId, documentHash);
    }

    /// @notice Revokes an existing document without deleting its historical record.
    /// @param documentId Unique identifier of the document to revoke.
    function revokeDocument(bytes32 documentId) external onlyOwner {
        require(documents[documentId].exists, "Document not found");
        Document storage doc = documents[documentId];
        require(doc.status != STATUS_REVOKED, "Document already revoked");

        doc.status = STATUS_REVOKED;

        if (properties[doc.propertyId].currentDocumentId == documentId) {
            properties[doc.propertyId].currentDocumentId = bytes32(0);
        }

        emit DocumentRevoked(documentId, doc.propertyId);
    }

    /// @notice Retrieves registered document information. Anyone can call this.
    /// @param documentId Unique identifier of the document to look up.
    /// @return id The document's unique ID.
    /// @return propertyId The associated property's ID.
    /// @return documentHash The stored document hash.
    /// @return registeredAt Timestamp when the document was registered.
    /// @return status Document status (1 = Current, 2 = Superseded, 3 = Revoked).
    function getDocument(bytes32 documentId)
        external
        view
        returns (
            bytes32 id,
            bytes32 propertyId,
            bytes32 documentHash,
            uint256 registeredAt,
            uint8 status
        )
    {
        require(documents[documentId].exists, "Document not found");
        Document memory doc = documents[documentId];
        return (
            doc.documentId,
            doc.propertyId,
            doc.documentHash,
            doc.registeredAt,
            doc.status
        );
    }

    /// @notice Verifies an uploaded document hash against a stored document record without reverting if missing.
    /// @param documentId Unique identifier of the document to check.
    /// @param uploadedHash Hash of the uploaded document to verify.
    /// @return hashMatches True if the document exists and its stored hash equals uploadedHash.
    /// @return status Document status (0 if not found, 1 = Current, 2 = Superseded, 3 = Revoked).
    function verifyDocument(bytes32 documentId, bytes32 uploadedHash)
        external
        view
        returns (bool hashMatches, uint8 status)
    {
        if (!documents[documentId].exists) {
            return (false, 0);
        }

        Document memory doc = documents[documentId];
        return (doc.documentHash == uploadedHash, doc.status);
    }
}
