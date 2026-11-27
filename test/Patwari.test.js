const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Patwari", function () {
  const STATUS_CURRENT = 1n;
  const STATUS_SUPERSEDED = 2n;
  const STATUS_REVOKED = 3n;

  async function deployPatwariFixture() {
    const [owner, alice, bob, carol] = await ethers.getSigners();
    const Patwari = await ethers.getContractFactory("Patwari");
    const patwari = await Patwari.deploy();
    return { patwari, owner, alice, bob, carol };
  }

  describe("Property Management", function () {
    it("should set the deployer as the contract owner", async function () {
      const { patwari, owner } = await deployPatwariFixture();
      expect(await patwari.owner()).to.equal(owner.address);
    });

    it("should allow the owner to register a property, emit an event, and let anyone retrieve it", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-101");

      await expect(patwari.registerProperty(propertyId, alice.address))
        .to.emit(patwari, "PropertyRegistered")
        .withArgs(propertyId, alice.address);

      // Anyone (e.g., bob) can retrieve the registered property information
      const [id, propertyOwner, currentDocumentId, registeredAt] = await patwari
        .connect(bob)
        .getProperty(propertyId);

      expect(id).to.equal(propertyId);
      expect(propertyOwner).to.equal(alice.address);
      expect(currentDocumentId).to.equal(ethers.ZeroHash);
      expect(registeredAt).to.be.greaterThan(0n);
    });

    it("should prevent non-owners from registering a property", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-102");

      await expect(
        patwari.connect(alice).registerProperty(propertyId, bob.address)
      ).to.be.revertedWith("Only the owner can perform this action");
    });

    it("should prevent duplicate property IDs", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-103");

      await patwari.registerProperty(propertyId, alice.address);

      await expect(
        patwari.registerProperty(propertyId, bob.address)
      ).to.be.revertedWith("Property ID already registered");
    });

    it("should reject zero property ID, zero address as property owner, and revert on unregistered lookup", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-104");

      await expect(
        patwari.registerProperty(ethers.ZeroHash, alice.address)
      ).to.be.revertedWith("Property ID cannot be zero");

      await expect(
        patwari.registerProperty(propertyId, ethers.ZeroAddress)
      ).to.be.revertedWith("Property owner cannot be zero address");

      await expect(patwari.getProperty(propertyId)).to.be.revertedWith(
        "Property not found"
      );
    });
  });

  describe("Document Management", function () {
    it("should allow the administrator to register a document and anyone to retrieve it", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-201");
      const documentId = ethers.id("DOC-201-V1");
      const documentHash = ethers.id("deed-v1-content");

      await patwari.registerProperty(propertyId, alice.address);

      await expect(
        patwari.registerDocument(documentId, propertyId, documentHash)
      )
        .to.emit(patwari, "DocumentRegistered")
        .withArgs(documentId, propertyId, documentHash);

      const [, , currentDocumentId] = await patwari.getProperty(propertyId);
      expect(currentDocumentId).to.equal(documentId);

      const [id, docPropertyId, storedHash, registeredAt, status] =
        await patwari.connect(bob).getDocument(documentId);

      expect(id).to.equal(documentId);
      expect(docPropertyId).to.equal(propertyId);
      expect(storedHash).to.equal(documentHash);
      expect(registeredAt).to.be.greaterThan(0n);
      expect(status).to.equal(STATUS_CURRENT);
    });

    it("should prevent unauthorized document registration", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-202");
      const documentId = ethers.id("DOC-202-V1");
      const documentHash = ethers.id("deed-content");

      await patwari.registerProperty(propertyId, alice.address);

      await expect(
        patwari
          .connect(alice)
          .registerDocument(documentId, propertyId, documentHash)
      ).to.be.revertedWith("Only the owner can perform this action");
    });

    it("should revert when registering a document for a nonexistent property", async function () {
      const { patwari } = await deployPatwariFixture();
      const missingPropertyId = ethers.id("PLOT-MISSING");
      const documentId = ethers.id("DOC-MISSING");
      const documentHash = ethers.id("deed-content");

      await expect(
        patwari.registerDocument(documentId, missingPropertyId, documentHash)
      ).to.be.revertedWith("Property not found");
    });

    it("should prevent duplicate document IDs", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-203");
      const documentId = ethers.id("DOC-203");
      const hash1 = ethers.id("deed-1");
      const hash2 = ethers.id("deed-2");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(documentId, propertyId, hash1);

      await expect(
        patwari.registerDocument(documentId, propertyId, hash2)
      ).to.be.revertedWith("Document ID already registered");
    });

    it("should reject a zero document hash", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-204");
      const documentId = ethers.id("DOC-204");

      await patwari.registerProperty(propertyId, alice.address);

      await expect(
        patwari.registerDocument(documentId, propertyId, ethers.ZeroHash)
      ).to.be.revertedWith("Document hash cannot be zero");
    });

    it("should supersede the previous document and emit DocumentSuperseded when a new document is registered", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-205");
      const doc1Id = ethers.id("DOC-205-V1");
      const doc2Id = ethers.id("DOC-205-V2");
      const hash1 = ethers.id("deed-v1");
      const hash2 = ethers.id("deed-v2");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(doc1Id, propertyId, hash1);

      await expect(patwari.registerDocument(doc2Id, propertyId, hash2))
        .to.emit(patwari, "DocumentSuperseded")
        .withArgs(doc1Id, propertyId, doc2Id)
        .and.to.emit(patwari, "DocumentRegistered")
        .withArgs(doc2Id, propertyId, hash2);

      const [, , currentDocumentId] = await patwari.getProperty(propertyId);
      expect(currentDocumentId).to.equal(doc2Id);

      // Historical document record is preserved and marked Superseded
      const [id1, , storedHash1, , status1] = await patwari.getDocument(doc1Id);
      expect(id1).to.equal(doc1Id);
      expect(storedHash1).to.equal(hash1);
      expect(status1).to.equal(STATUS_SUPERSEDED);

      const [id2, , storedHash2, , status2] = await patwari.getDocument(doc2Id);
      expect(id2).to.equal(doc2Id);
      expect(storedHash2).to.equal(hash2);
      expect(status2).to.equal(STATUS_CURRENT);
    });

    it("should allow the administrator to revoke a document and clear currentDocumentId if active", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-206");
      const docId = ethers.id("DOC-206");
      const docHash = ethers.id("deed-206");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(docId, propertyId, docHash);

      await expect(patwari.revokeDocument(docId))
        .to.emit(patwari, "DocumentRevoked")
        .withArgs(docId, propertyId);

      const [, , currentDocumentId] = await patwari.getProperty(propertyId);
      expect(currentDocumentId).to.equal(ethers.ZeroHash);

      const [id, , storedHash, , status] = await patwari.getDocument(docId);
      expect(id).to.equal(docId);
      expect(storedHash).to.equal(docHash);
      expect(status).to.equal(STATUS_REVOKED);
    });

    it("should verify correct and incorrect hashes across document statuses", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-207");
      const doc1Id = ethers.id("DOC-207-V1");
      const doc2Id = ethers.id("DOC-207-V2");
      const hash1 = ethers.id("deed-v1");
      const hash2 = ethers.id("deed-v2");
      const wrongHash = ethers.id("tampered-deed");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(doc1Id, propertyId, hash1);

      // Current document: matching vs non-matching hash
      let [matches, status] = await patwari
        .connect(bob)
        .verifyDocument(doc1Id, hash1);
      expect(matches).to.equal(true);
      expect(status).to.equal(STATUS_CURRENT);

      [matches, status] = await patwari.verifyDocument(doc1Id, wrongHash);
      expect(matches).to.equal(false);
      expect(status).to.equal(STATUS_CURRENT);

      // Supersede doc1 with doc2, then revoke doc2
      await patwari.registerDocument(doc2Id, propertyId, hash2);
      [matches, status] = await patwari.verifyDocument(doc1Id, hash1);
      expect(matches).to.equal(true);
      expect(status).to.equal(STATUS_SUPERSEDED);

      await patwari.revokeDocument(doc2Id);
      [matches, status] = await patwari.verifyDocument(doc2Id, hash2);
      expect(matches).to.equal(true);
      expect(status).to.equal(STATUS_REVOKED);
    });

    it("should verify nonexistent documents without reverting", async function () {
      const { patwari } = await deployPatwariFixture();
      const missingDocId = ethers.id("DOC-NONEXISTENT");

      const [matches, status] = await patwari.verifyDocument(
        missingDocId,
        ethers.id("any-hash")
      );
      expect(matches).to.equal(false);
      expect(status).to.equal(0n);

      // Also verify zero uploaded hash against nonexistent document returns false
      const [zeroMatches, zeroStatus] = await patwari.verifyDocument(
        missingDocId,
        ethers.ZeroHash
      );
      expect(zeroMatches).to.equal(false);
      expect(zeroStatus).to.equal(0n);
    });

    it("should prevent invalid revocations (unauthorized, nonexistent, or already revoked)", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-208");
      const docId = ethers.id("DOC-208");
      const missingDocId = ethers.id("DOC-MISSING-208");
      const docHash = ethers.id("deed-208");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(docId, propertyId, docHash);

      await expect(
        patwari.connect(alice).revokeDocument(docId)
      ).to.be.revertedWith("Only the owner can perform this action");

      await expect(patwari.revokeDocument(missingDocId)).to.be.revertedWith(
        "Document not found"
      );

      await patwari.revokeDocument(docId);

      await expect(patwari.revokeDocument(docId)).to.be.revertedWith(
        "Document already revoked"
      );
    });

    it("should reject registering a document with a zero document ID", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-209");
      const docHash = ethers.id("deed-209");

      await patwari.registerProperty(propertyId, alice.address);

      await expect(
        patwari.registerDocument(ethers.ZeroHash, propertyId, docHash)
      ).to.be.revertedWith("Document ID cannot be zero");
    });

    it("should revert when calling getDocument() with a nonexistent document ID", async function () {
      const { patwari } = await deployPatwariFixture();
      const missingDocId = ethers.id("DOC-DOES-NOT-EXIST");

      await expect(patwari.getDocument(missingDocId)).to.be.revertedWith(
        "Document not found"
      );
    });

    it("should not affect the current document or currentDocumentId when revoking a superseded document", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-210");
      const doc1Id = ethers.id("DOC-210-V1");
      const doc2Id = ethers.id("DOC-210-V2");
      const hash1 = ethers.id("deed-210-v1");
      const hash2 = ethers.id("deed-210-v2");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(doc1Id, propertyId, hash1);
      await patwari.registerDocument(doc2Id, propertyId, hash2);

      await expect(patwari.revokeDocument(doc1Id))
        .to.emit(patwari, "DocumentRevoked")
        .withArgs(doc1Id, propertyId);

      // Superseded document is now Revoked
      const [, , , , doc1Status] = await patwari.getDocument(doc1Id);
      expect(doc1Status).to.equal(STATUS_REVOKED);

      // Current document and property's currentDocumentId remain unchanged
      const [, , currentDocumentId] = await patwari.getProperty(propertyId);
      expect(currentDocumentId).to.equal(doc2Id);

      const [, , storedHash2, , doc2Status] = await patwari.getDocument(doc2Id);
      expect(storedHash2).to.equal(hash2);
      expect(doc2Status).to.equal(STATUS_CURRENT);
    });

    it("should prevent reusing a document ID across two different properties", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyA = ethers.id("PLOT-211-A");
      const propertyB = ethers.id("PLOT-211-B");
      const sharedDocId = ethers.id("DOC-SHARED-211");
      const hashA = ethers.id("deed-a");
      const hashB = ethers.id("deed-b");

      await patwari.registerProperty(propertyA, alice.address);
      await patwari.registerProperty(propertyB, bob.address);
      await patwari.registerDocument(sharedDocId, propertyA, hashA);

      await expect(
        patwari.registerDocument(sharedDocId, propertyB, hashB)
      ).to.be.revertedWith("Document ID already registered");

      const [, ownerB, currentDocB] = await patwari.getProperty(propertyB);
      expect(ownerB).to.equal(bob.address);
      expect(currentDocB).to.equal(ethers.ZeroHash);
    });
  });

  describe("Ownership Transfers", function () {
    it("should transfer ownership atomically, supersede old document, register new document, and preserve history", async function () {
      const { patwari, owner, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-301");
      const oldDocId = ethers.id("DOC-301-V1");
      const oldDocHash = ethers.id("deed-301-v1");
      const newDocId = ethers.id("DOC-301-V2");
      const newDocHash = ethers.id("deed-301-v2");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(oldDocId, propertyId, oldDocHash);

      await expect(
        patwari.transferPropertyOwnership(
          propertyId,
          bob.address,
          newDocId,
          newDocHash
        )
      )
        .to.emit(patwari, "DocumentSuperseded")
        .withArgs(oldDocId, propertyId, newDocId)
        .and.to.emit(patwari, "DocumentRegistered")
        .withArgs(newDocId, propertyId, newDocHash)
        .and.to.emit(patwari, "PropertyOwnershipTransferred")
        .withArgs(propertyId, alice.address, bob.address, newDocId);

      // Property owner and current document ID are updated
      const [, updatedOwner, currentDocumentId] =
        await patwari.getProperty(propertyId);
      expect(updatedOwner).to.equal(bob.address);
      expect(currentDocumentId).to.equal(newDocId);

      // Administrator contract owner remains unchanged
      expect(await patwari.owner()).to.equal(owner.address);

      // Old document remains accessible and is marked Superseded
      const [id1, prop1, hash1, , status1] = await patwari.getDocument(oldDocId);
      expect(id1).to.equal(oldDocId);
      expect(prop1).to.equal(propertyId);
      expect(hash1).to.equal(oldDocHash);
      expect(status1).to.equal(STATUS_SUPERSEDED);

      // New document is registered as Current
      const [id2, prop2, hash2, , status2] = await patwari.getDocument(newDocId);
      expect(id2).to.equal(newDocId);
      expect(prop2).to.equal(propertyId);
      expect(hash2).to.equal(newDocHash);
      expect(status2).to.equal(STATUS_CURRENT);
    });

    it("should transfer ownership of a property with no previous document", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-302");
      const newDocId = ethers.id("DOC-302-V1");
      const newDocHash = ethers.id("deed-302-v1");

      await patwari.registerProperty(propertyId, alice.address);

      const tx = patwari.transferPropertyOwnership(
        propertyId,
        bob.address,
        newDocId,
        newDocHash
      );

      await expect(tx)
        .to.emit(patwari, "DocumentRegistered")
        .withArgs(newDocId, propertyId, newDocHash)
        .and.to.emit(patwari, "PropertyOwnershipTransferred")
        .withArgs(propertyId, alice.address, bob.address, newDocId);

      await expect(tx).to.not.emit(patwari, "DocumentSuperseded");

      const [, updatedOwner, currentDocumentId] =
        await patwari.getProperty(propertyId);
      expect(updatedOwner).to.equal(bob.address);
      expect(currentDocumentId).to.equal(newDocId);

      const [, , storedHash, , status] = await patwari.getDocument(newDocId);
      expect(storedHash).to.equal(newDocHash);
      expect(status).to.equal(STATUS_CURRENT);
    });

    it("should prevent unauthorized users (including the current property owner) from transferring ownership", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-303");
      const docId = ethers.id("DOC-303-V1");
      const docHash = ethers.id("deed-303-v1");
      const newDocId = ethers.id("DOC-303-V2");
      const newDocHash = ethers.id("deed-303-v2");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(docId, propertyId, docHash);

      await expect(
        patwari
          .connect(alice)
          .transferPropertyOwnership(
            propertyId,
            bob.address,
            newDocId,
            newDocHash
          )
      ).to.be.revertedWith("Only the owner can perform this action");

      await expect(
        patwari
          .connect(bob)
          .transferPropertyOwnership(
            propertyId,
            bob.address,
            newDocId,
            newDocHash
          )
      ).to.be.revertedWith("Only the owner can perform this action");
    });

    it("should revert when transferring a nonexistent property", async function () {
      const { patwari, bob } = await deployPatwariFixture();

      await expect(
        patwari.transferPropertyOwnership(
          ethers.id("PLOT-NONEXISTENT"),
          bob.address,
          ethers.id("DOC-NEW"),
          ethers.id("hash-new")
        )
      ).to.be.revertedWith("Property not found");
    });

    it("should reject zero address as new property owner during transfer", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-304");

      await patwari.registerProperty(propertyId, alice.address);

      await expect(
        patwari.transferPropertyOwnership(
          propertyId,
          ethers.ZeroAddress,
          ethers.id("DOC-304"),
          ethers.id("hash-304")
        )
      ).to.be.revertedWith("New property owner cannot be zero address");
    });

    it("should reject zero document ID, duplicate document ID, and zero document hash during transfer", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-305");
      const existingDocId = ethers.id("DOC-305-V1");
      const existingHash = ethers.id("deed-305-v1");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(existingDocId, propertyId, existingHash);

      await expect(
        patwari.transferPropertyOwnership(
          propertyId,
          bob.address,
          ethers.ZeroHash,
          ethers.id("hash-new")
        )
      ).to.be.revertedWith("Document ID cannot be zero");

      await expect(
        patwari.transferPropertyOwnership(
          propertyId,
          bob.address,
          existingDocId,
          ethers.id("hash-new")
        )
      ).to.be.revertedWith("Document ID already registered");

      await expect(
        patwari.transferPropertyOwnership(
          propertyId,
          bob.address,
          ethers.id("DOC-305-V2"),
          ethers.ZeroHash
        )
      ).to.be.revertedWith("Document hash cannot be zero");
    });

    it("should leave original property and document records unchanged when a transfer fails", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-306");
      const existingDocId = ethers.id("DOC-306-V1");
      const existingHash = ethers.id("deed-306-v1");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(existingDocId, propertyId, existingHash);

      // Fail after propertyOwner assignment check (e.g., duplicate document ID)
      await expect(
        patwari.transferPropertyOwnership(
          propertyId,
          bob.address,
          existingDocId,
          ethers.id("deed-306-v2")
        )
      ).to.be.revertedWith("Document ID already registered");

      // Fail due to zero hash
      await expect(
        patwari.transferPropertyOwnership(
          propertyId,
          bob.address,
          ethers.id("DOC-306-V2"),
          ethers.ZeroHash
        )
      ).to.be.revertedWith("Document hash cannot be zero");

      // Property and document records remain completely unchanged
      const [, currentOwner, currentDocumentId] =
        await patwari.getProperty(propertyId);
      expect(currentOwner).to.equal(alice.address);
      expect(currentDocumentId).to.equal(existingDocId);

      const [, , storedHash, , status] =
        await patwari.getDocument(existingDocId);
      expect(storedHash).to.equal(existingHash);
      expect(status).to.equal(STATUS_CURRENT);
    });

    it("should reject self-transfer to the property's current owner and leave state unchanged", async function () {
      const { patwari, alice } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-307");
      const doc1Id = ethers.id("DOC-307-V1");
      const doc1Hash = ethers.id("deed-307-v1");
      const doc2Id = ethers.id("DOC-307-V2");
      const doc2Hash = ethers.id("deed-307-v2");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(doc1Id, propertyId, doc1Hash);

      await expect(
        patwari.transferPropertyOwnership(
          propertyId,
          alice.address,
          doc2Id,
          doc2Hash
        )
      ).to.be.revertedWith("New owner must be different from current owner");

      const [, currentOwner, currentDocumentId] =
        await patwari.getProperty(propertyId);
      expect(currentOwner).to.equal(alice.address);
      expect(currentDocumentId).to.equal(doc1Id);

      const [, , , , doc1Status] = await patwari.getDocument(doc1Id);
      expect(doc1Status).to.equal(STATUS_CURRENT);
      await expect(patwari.getDocument(doc2Id)).to.be.revertedWith(
        "Document not found"
      );
    });

    it("should transfer ownership after the previous document was revoked and keep the revoked document revoked", async function () {
      const { patwari, alice, bob } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-308");
      const revokedDocId = ethers.id("DOC-308-V1");
      const revokedHash = ethers.id("deed-308-v1");
      const newDocId = ethers.id("DOC-308-V2");
      const newHash = ethers.id("deed-308-v2");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(revokedDocId, propertyId, revokedHash);
      await patwari.revokeDocument(revokedDocId);

      const tx = patwari.transferPropertyOwnership(
        propertyId,
        bob.address,
        newDocId,
        newHash
      );

      await expect(tx)
        .to.emit(patwari, "DocumentRegistered")
        .withArgs(newDocId, propertyId, newHash)
        .and.to.emit(patwari, "PropertyOwnershipTransferred")
        .withArgs(propertyId, alice.address, bob.address, newDocId);

      await expect(tx).to.not.emit(patwari, "DocumentSuperseded");

      const [, updatedOwner, currentDocumentId] =
        await patwari.getProperty(propertyId);
      expect(updatedOwner).to.equal(bob.address);
      expect(currentDocumentId).to.equal(newDocId);

      const [, , , , revokedStatus] = await patwari.getDocument(revokedDocId);
      expect(revokedStatus).to.equal(STATUS_REVOKED);

      const [, , storedNewHash, , newStatus] =
        await patwari.getDocument(newDocId);
      expect(storedNewHash).to.equal(newHash);
      expect(newStatus).to.equal(STATUS_CURRENT);
    });

    it("should handle multiple consecutive transfers (Alice -> Bob -> Carol) and preserve full document history", async function () {
      const { patwari, alice, bob, carol } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-309");
      const doc1Id = ethers.id("DOC-309-V1");
      const doc2Id = ethers.id("DOC-309-V2");
      const doc3Id = ethers.id("DOC-309-V3");
      const hash1 = ethers.id("deed-309-v1");
      const hash2 = ethers.id("deed-309-v2");
      const hash3 = ethers.id("deed-309-v3");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(doc1Id, propertyId, hash1);

      await patwari.transferPropertyOwnership(
        propertyId,
        bob.address,
        doc2Id,
        hash2
      );

      await expect(
        patwari.transferPropertyOwnership(
          propertyId,
          carol.address,
          doc3Id,
          hash3
        )
      )
        .to.emit(patwari, "DocumentSuperseded")
        .withArgs(doc2Id, propertyId, doc3Id)
        .and.to.emit(patwari, "PropertyOwnershipTransferred")
        .withArgs(propertyId, bob.address, carol.address, doc3Id);

      const [, finalOwner, currentDocumentId] =
        await patwari.getProperty(propertyId);
      expect(finalOwner).to.equal(carol.address);
      expect(currentDocumentId).to.equal(doc3Id);

      const [, , , , status1] = await patwari.getDocument(doc1Id);
      const [, , , , status2] = await patwari.getDocument(doc2Id);
      const [, , , , status3] = await patwari.getDocument(doc3Id);
      expect(status1).to.equal(STATUS_SUPERSEDED);
      expect(status2).to.equal(STATUS_SUPERSEDED);
      expect(status3).to.equal(STATUS_CURRENT);
    });

    it("should reject reusing a document ID from another property during ownership transfer and leave state unchanged", async function () {
      const { patwari, alice, bob, carol } = await deployPatwariFixture();
      const propertyA = ethers.id("PLOT-310-A");
      const propertyB = ethers.id("PLOT-310-B");
      const docAId = ethers.id("DOC-310-A");
      const docBId = ethers.id("DOC-310-B");
      const hashA = ethers.id("deed-310-a");
      const hashB = ethers.id("deed-310-b");

      await patwari.registerProperty(propertyA, alice.address);
      await patwari.registerDocument(docAId, propertyA, hashA);

      await patwari.registerProperty(propertyB, bob.address);
      await patwari.registerDocument(docBId, propertyB, hashB);

      await expect(
        patwari.transferPropertyOwnership(
          propertyB,
          carol.address,
          docAId,
          ethers.id("new-hash")
        )
      ).to.be.revertedWith("Document ID already registered");

      const [, ownerB, currentDocB] = await patwari.getProperty(propertyB);
      expect(ownerB).to.equal(bob.address);
      expect(currentDocB).to.equal(docBId);

      const [, , , , statusB] = await patwari.getDocument(docBId);
      expect(statusB).to.equal(STATUS_CURRENT);
    });

    it("should allow verifying both old and new documents after an ownership transfer", async function () {
      const { patwari, alice, bob, carol } = await deployPatwariFixture();
      const propertyId = ethers.id("PLOT-311");
      const oldDocId = ethers.id("DOC-311-V1");
      const newDocId = ethers.id("DOC-311-V2");
      const oldHash = ethers.id("deed-311-v1");
      const newHash = ethers.id("deed-311-v2");
      const wrongHash = ethers.id("wrong-hash-311");

      await patwari.registerProperty(propertyId, alice.address);
      await patwari.registerDocument(oldDocId, propertyId, oldHash);
      await patwari.transferPropertyOwnership(
        propertyId,
        bob.address,
        newDocId,
        newHash
      );

      let [matches, status] = await patwari
        .connect(carol)
        .verifyDocument(oldDocId, oldHash);
      expect(matches).to.equal(true);
      expect(status).to.equal(STATUS_SUPERSEDED);

      [matches, status] = await patwari
        .connect(carol)
        .verifyDocument(newDocId, newHash);
      expect(matches).to.equal(true);
      expect(status).to.equal(STATUS_CURRENT);

      [matches, status] = await patwari
        .connect(carol)
        .verifyDocument(newDocId, wrongHash);
      expect(matches).to.equal(false);
      expect(status).to.equal(STATUS_CURRENT);
    });
  });
});
