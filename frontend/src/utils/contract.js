
import {
  BrowserProvider,
  Contract,
  FallbackProvider,
  JsonRpcProvider,
  Network,
  id,
  getAddress,
} from "ethers";

export const CONTRACT_ADDRESS = "0x71512681f131296888a3907B57e3de273Cb37D22";
const FUJI_CHAIN_ID = "0xa869";
const FUJI_CHAIN_ID_NUMBER = 43113;
const FUJI_NETWORK_ID = Network.from(FUJI_CHAIN_ID_NUMBER);
const FUJI_RPC_URLS = [
  "https://avalanche-fuji-c-chain-rpc.publicnode.com",
  "https://avalanche-fuji.drpc.org",
  "https://api.avax-test.network/ext/bc/C/rpc",
];
// Matches deployments/fuji.json; kept local for frontend-only Vercel builds.
const FUJI_DEPLOYMENT_BLOCK = 61676984;
const HISTORY_BLOCK_CHUNK_SIZE = 2000;
const RPC_DETAIL_BATCH_SIZE = 20;
const PLAIN_ID_CACHE_KEY = "patwari-history-plain-ids";
const BYTES32_ID_REGEX = /^0x[\da-fA-F]{64}$/;
const FUJI_NETWORK = {
  chainId: FUJI_CHAIN_ID,
  chainName: "Avalanche Fuji Testnet",
  nativeCurrency: {
    name: "Avalanche",
    symbol: "AVAX",
    decimals: 18,
  },
  rpcUrls: FUJI_RPC_URLS,
  blockExplorerUrls: ["https://testnet.snowtrace.io"],
};

function createFujiReadProvider() {
  const providers = FUJI_RPC_URLS.map((url, index) => ({
    provider: new JsonRpcProvider(url, FUJI_NETWORK_ID, {
      staticNetwork: FUJI_NETWORK_ID,
    }),
    priority: index + 1,
    stallTimeout: 500,
  }));
  return new FallbackProvider(providers, FUJI_NETWORK_ID, { quorum: 1 });
}

export async function checkFujiContractReachable() {
  const provider = createFujiReadProvider();
  const contract = new Contract(CONTRACT_ADDRESS, ABI, provider);
  await contract.owner();
  return true;
}

const ABI = [
  "function owner() view returns (address)",
  "function registerProperty(bytes32 propertyId, address propertyOwner)",
  "function registerDocument(bytes32 documentId, bytes32 propertyId, bytes32 documentHash)",
  "function transferPropertyOwnership(bytes32 propertyId, address newPropertyOwner, bytes32 newDocumentId, bytes32 newDocumentHash)",
  "function revokeDocument(bytes32 documentId)",
  "function getProperty(bytes32 propertyId) view returns (bytes32 id, address propertyOwner, bytes32 currentDocumentId, uint256 registeredAt)",
  "function getDocument(bytes32 documentId) view returns (bytes32 id, bytes32 propertyId, bytes32 documentHash, uint256 registeredAt, uint8 status)",
  "function verifyDocument(bytes32 documentId, bytes32 uploadedHash) view returns (bool hashMatches, uint8 status)",
  "event PropertyRegistered(bytes32 indexed propertyId, address indexed propertyOwner)",
  "event DocumentRegistered(bytes32 indexed documentId, bytes32 indexed propertyId, bytes32 documentHash)",
  "event DocumentSuperseded(bytes32 indexed documentId, bytes32 indexed propertyId, bytes32 indexed newDocumentId)",
  "event DocumentRevoked(bytes32 indexed documentId, bytes32 indexed propertyId)",
  "event PropertyOwnershipTransferred(bytes32 indexed propertyId, address indexed previousOwner, address indexed newOwner, bytes32 newDocumentId)",
];

export const STATUS_LABELS = {
  0: "Not found",
  1: "Current",
  2: "Superseded",
  3: "Revoked",
};

export function toBytes32(text) {
  if (typeof text !== "string") {
    throw new TypeError("ID must be a string.");
  }
  return id(text.trim());
}

export function hashToBytes32(hex) {
  if (typeof hex !== "string") {
    throw new TypeError("SHA-256 hash must be a hexadecimal string.");
  }

  const digest = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (!/^[\da-fA-F]{64}$/.test(digest)) {
    throw new Error("Invalid SHA-256 hash: expected exactly 64 hexadecimal characters.");
  }
  return `0x${digest.toLowerCase()}`;
}

function readPlainIdMap() {
  const hashToPlainId = new Map();
  if (typeof window === "undefined") return hashToPlainId;

  try {
    const stored = window.localStorage.getItem(PLAIN_ID_CACHE_KEY);
    const values = stored ? JSON.parse(stored) : {};
    if (values && typeof values === "object" && !Array.isArray(values)) {
      for (const [hash, plainId] of Object.entries(values)) {
        if (typeof plainId === "string" && BYTES32_ID_REGEX.test(hash)) {
          hashToPlainId.set(hash.toLowerCase(), plainId);
        }
      }
    }
  } catch (error) {
    console.warn("Could not read cached registry ID labels.", error);
  }

  return hashToPlainId;
}

function rememberPlainIds(...plainIds) {
  if (typeof window === "undefined") return;

  const hashToPlainId = readPlainIdMap();
  for (const value of plainIds) {
    if (typeof value !== "string" || !value.trim()) continue;
    const plainId = value.trim();
    hashToPlainId.set(id(plainId).toLowerCase(), plainId);
  }

  try {
    window.localStorage.setItem(
      PLAIN_ID_CACHE_KEY,
      JSON.stringify(Object.fromEntries(hashToPlainId))
    );
  } catch (error) {
    console.warn("Could not cache registry ID labels for history.", error);
  }
}

function describeId(value, hashToPlainId) {
  const text = String(value).trim();
  if (BYTES32_ID_REGEX.test(text)) {
    const hash = text.toLowerCase();
    return { hash, value: hashToPlainId.get(hash) || text };
  }

  const hash = id(text).toLowerCase();
  hashToPlainId.set(hash, text);
  return { hash, value: text };
}

function resolveEventId(value, transactionId, hashToPlainId) {
  const descriptor = describeId(value, hashToPlainId);
  if (
    BYTES32_ID_REGEX.test(String(value)) &&
    descriptor.value === descriptor.hash &&
    transactionId?.hash === descriptor.hash
  ) {
    return transactionId.value;
  }
  return descriptor.value;
}

function parseTransactionIds(parsedTransaction, hashToPlainId) {
  const args = parsedTransaction.args;
  switch (parsedTransaction.name) {
    case "registerProperty":
      return { propertyId: describeId(args[0], hashToPlainId) };
    case "registerDocument":
      return {
        documentId: describeId(args[0], hashToPlainId),
        propertyId: describeId(args[1], hashToPlainId),
      };
    case "transferPropertyOwnership":
      return {
        propertyId: describeId(args[0], hashToPlainId),
        documentId: describeId(args[2], hashToPlainId),
      };
    case "revokeDocument":
      return { documentId: describeId(args[0], hashToPlainId) };
    default:
      return {};
  }
}

async function getOwnerContract() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("MetaMask was not detected. Install or enable a wallet to continue.");
  }

  const injectedProvider = window.ethereum;
  const initialProvider = new BrowserProvider(injectedProvider);
  await initialProvider.send("eth_requestAccounts", []);

  const chainId = await initialProvider.send("eth_chainId", []);
  if (chainId.toLowerCase() !== FUJI_CHAIN_ID) {
    try {
      await injectedProvider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: FUJI_CHAIN_ID }],
      });
    } catch (error) {
      if (error?.code !== 4902) {
        throw error;
      }
      await injectedProvider.request({
        method: "wallet_addEthereumChain",
        params: [FUJI_NETWORK],
      });
      await injectedProvider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: FUJI_CHAIN_ID }],
      });
    }
  }

  // Use a new provider after a network switch so it reads the active chain.
  const provider = new BrowserProvider(injectedProvider);
  const activeChainId = await provider.send("eth_chainId", []);
  if (activeChainId.toLowerCase() !== FUJI_CHAIN_ID) {
    throw new Error("MetaMask is not connected to Avalanche Fuji Testnet.");
  }

  const accounts = await provider.send("eth_requestAccounts", []);
  const account = accounts[0];
  if (!account) {
    throw new Error("No wallet account is connected.");
  }

  const contract = new Contract(CONTRACT_ADDRESS, ABI, provider);
  const owner = await contract.owner();
  if (getAddress(account) !== getAddress(owner)) {
    throw new Error(
      `Connected wallet (${getAddress(account)}) is not the Patwari contract owner.`
    );
  }

  return new Contract(CONTRACT_ADDRESS, ABI, await provider.getSigner(account));
}

export async function registerPropertyOnChain(propertyId, ownerAddress) {
  const contract = await getOwnerContract();
  const transaction = await contract.registerProperty(
    toBytes32(propertyId),
    ownerAddress
  );
  await transaction.wait();
  rememberPlainIds(propertyId);
  return transaction.hash;
}

export async function registerDocumentOnChain(
  documentId,
  propertyId,
  sha256Hex
) {
  const contract = await getOwnerContract();
  const transaction = await contract.registerDocument(
    toBytes32(documentId),
    toBytes32(propertyId),
    hashToBytes32(sha256Hex)
  );
  await transaction.wait();
  rememberPlainIds(documentId, propertyId);
  return transaction.hash;
}

export async function transferPropertyOwnershipOnChain(
  propertyId,
  newPropertyOwner,
  newDocumentId,
  sha256Hex
) {
  const contract = await getOwnerContract();
  const transaction = await contract.transferPropertyOwnership(
    toBytes32(propertyId),
    newPropertyOwner,
    toBytes32(newDocumentId),
    hashToBytes32(sha256Hex)
  );
  await transaction.wait();
  rememberPlainIds(propertyId, newDocumentId);
  return transaction.hash;
}

export async function revokeDocumentOnChain(documentId) {
  const contract = await getOwnerContract();
  const transaction = await contract.revokeDocument(toBytes32(documentId));
  await transaction.wait();
  rememberPlainIds(documentId);
  return transaction.hash;
}

export async function verifyDocumentOnChain(documentId, sha256Hex) {
  const provider = createFujiReadProvider();
  const contract = new Contract(CONTRACT_ADDRESS, ABI, provider);
  const [hashMatches, status] = await contract.verifyDocument(
    toBytes32(documentId),
    hashToBytes32(sha256Hex)
  );
  return { hashMatches, status: Number(status) };
}

export async function getPropertyOnChain(propertyId) {
  const provider = createFujiReadProvider();
  const contract = new Contract(CONTRACT_ADDRESS, ABI, provider);
  const [, propertyOwner, currentDocumentId, registeredAt] =
    await contract.getProperty(toBytes32(propertyId));
  return {
    propertyOwner,
    currentDocumentId,
    registeredAt: Number(registeredAt),
  };
}

export async function getPropertyByBytes32(propertyIdBytes32) {
  if (!/^0x[\da-fA-F]{64}$/.test(propertyIdBytes32)) {
    throw new Error("Property ID must be a 32-byte hexadecimal value.");
  }

  const provider = createFujiReadProvider();
  const contract = new Contract(CONTRACT_ADDRESS, ABI, provider);
  const [, propertyOwner, currentDocumentId, registeredAt] =
    await contract.getProperty(propertyIdBytes32);
  return {
    propertyOwner,
    currentDocumentId,
    registeredAt: Number(registeredAt),
  };
}

export async function getDocumentOnChain(documentIdBytes32) {
  const provider = createFujiReadProvider();
  const contract = new Contract(CONTRACT_ADDRESS, ABI, provider);
  const [, propertyId, documentHash, registeredAt, status] =
    await contract.getDocument(documentIdBytes32);
  return {
    propertyId,
    documentHash,
    registeredAt: Number(registeredAt),
    status: Number(status),
  };
}

export async function getOnChainHistory() {
  if (!Number.isSafeInteger(FUJI_DEPLOYMENT_BLOCK) || FUJI_DEPLOYMENT_BLOCK < 0) {
    throw new Error("Fuji deployment block is not configured correctly.");
  }

  const provider = createFujiReadProvider();
  const contract = new Contract(CONTRACT_ADDRESS, ABI, provider);
  const hashToPlainId = readPlainIdMap();
  const latestBlock = await provider.getBlockNumber();
  const eventStatuses = {
    PropertyRegistered: "Registered",
    PropertyOwnershipTransferred: "Transferred",
    DocumentRegistered: "Document Anchored",
    DocumentRevoked: "Revoked",
    DocumentSuperseded: "Document Superseded",
  };
  const fetchedLogs = [];
  for (
    let fromBlock = FUJI_DEPLOYMENT_BLOCK;
    fromBlock <= latestBlock;
    fromBlock += HISTORY_BLOCK_CHUNK_SIZE
  ) {
    const toBlock = Math.min(
      fromBlock + HISTORY_BLOCK_CHUNK_SIZE - 1,
      latestBlock
    );
    const logs = await provider.getLogs({
      address: CONTRACT_ADDRESS,
      fromBlock,
      toBlock,
    });
    for (const log of logs) {
      const parsed = contract.interface.parseLog(log);
      if (!parsed || !eventStatuses[parsed.name]) continue;
      fetchedLogs.push({
        name: parsed.name,
        status: eventStatuses[parsed.name],
        args: parsed.args,
        log,
      });
    }
    if (toBlock < latestBlock) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  const transactionHashes = [
    ...new Set(fetchedLogs.map(({ log }) => log.transactionHash).filter(Boolean)),
  ];
  const transactionIdsByHash = new Map();
  for (
    let index = 0;
    index < transactionHashes.length;
    index += RPC_DETAIL_BATCH_SIZE
  ) {
    const transactionBatch = transactionHashes.slice(
      index,
      index + RPC_DETAIL_BATCH_SIZE
    );
    const transactionIds = await Promise.all(
      transactionBatch.map(async (transactionHash) => {
        try {
          const transaction = await provider.getTransaction(transactionHash);
          if (!transaction) return [transactionHash, {}];

          const parsedTransaction = contract.interface.parseTransaction({
            data: transaction.data,
          });
          return [
            transactionHash,
            parsedTransaction
              ? parseTransactionIds(parsedTransaction, hashToPlainId)
              : {},
          ];
        } catch (error) {
          console.warn(
            `Could not decode registry transaction ${transactionHash}.`,
            error
          );
          return [transactionHash, {}];
        }
      })
    );
    for (const [transactionHash, ids] of transactionIds) {
      transactionIdsByHash.set(transactionHash, ids);
    }
  }

  const propertiesById = new Map();
  function getOrCreateProperty(propertyIdHash, propertyId) {
    const key = propertyIdHash.toLowerCase();
    if (!propertiesById.has(key)) {
      propertiesById.set(key, {
        propertyIdHash,
        propertyId,
        currentOwner: "",
        currentDocumentId: "",
        registeredAt: 0,
        registeredAtBlock: 0,
        events: [],
      });
    }
    return propertiesById.get(key);
  }

  const ledger = fetchedLogs.map(({ name, status, args, log }) => {
    const propertyIdHash =
      name === "PropertyRegistered" ||
      name === "PropertyOwnershipTransferred"
        ? String(args[0])
        : name === "DocumentRegistered" ||
            name === "DocumentRevoked" ||
            name === "DocumentSuperseded"
          ? String(args[1])
          : "";
    const transactionIds = transactionIdsByHash.get(log.transactionHash) || {};
    const propertyId = resolveEventId(
      propertyIdHash,
      transactionIds.propertyId,
      hashToPlainId
    );
    const property = getOrCreateProperty(propertyIdHash, propertyId);
    const event = {
      name,
      status,
      propertyId,
      propertyIdHash,
      fromAddress: "",
      toAddress: "",
      documentId: "",
      documentIdHash: "",
      blockNumber: log.blockNumber,
      logIndex: Number(log.index ?? log.logIndex ?? 0),
      timestamp: 0,
      transactionHash: log.transactionHash,
    };

    let documentIdHash = "";
    if (name === "PropertyRegistered") {
      event.toAddress = String(args[1]);
    } else if (name === "PropertyOwnershipTransferred") {
      event.fromAddress = String(args[1]);
      event.toAddress = String(args[2]);
      documentIdHash = String(args[3]);
    } else if (name === "DocumentRegistered") {
      documentIdHash = String(args[0]);
    } else if (
      name === "DocumentRevoked" ||
      name === "DocumentSuperseded"
    ) {
      documentIdHash = String(args[0]);
    }
    event.documentIdHash = documentIdHash;
    event.documentId = documentIdHash
      ? resolveEventId(
          documentIdHash,
          transactionIds.documentId,
          hashToPlainId
        )
      : "";

    property.events.push(event);
    return event;
  });

  const blockNumbers = [...new Set(ledger.map((event) => event.blockNumber))];
  const timestampByBlock = new Map();
  for (let index = 0; index < blockNumbers.length; index += RPC_DETAIL_BATCH_SIZE) {
    const blockBatch = blockNumbers.slice(index, index + RPC_DETAIL_BATCH_SIZE);
    const blocks = await Promise.all(
      blockBatch.map(async (blockNumber) => {
        const block = await provider.getBlock(blockNumber);
        if (!block) {
          throw new Error(`Could not load Fuji block ${blockNumber}.`);
        }
        return [blockNumber, Number(block.timestamp)];
      })
    );
    for (const [blockNumber, timestamp] of blocks) {
      timestampByBlock.set(blockNumber, timestamp);
    }
  }

  for (const event of ledger) {
    event.timestamp = timestampByBlock.get(event.blockNumber) || 0;
  }

  const properties = [...propertiesById.values()];
  for (
    let index = 0;
    index < properties.length;
    index += RPC_DETAIL_BATCH_SIZE
  ) {
    const propertyBatch = properties.slice(index, index + RPC_DETAIL_BATCH_SIZE);
    await Promise.all(
      propertyBatch.map(async (property) => {
        const [, currentOwner, currentDocumentId, registeredAt] =
          await contract.getProperty(property.propertyIdHash);
        const registration = property.events.find(
          (event) => event.name === "PropertyRegistered"
        );
        property.currentOwner = String(currentOwner);
        property.currentDocumentId = describeId(
          currentDocumentId,
          hashToPlainId
        ).value;
        property.registeredAt = Number(registeredAt);
        property.registeredAtBlock = registration?.blockNumber || 0;
        property.events.sort(
          (left, right) =>
            left.blockNumber - right.blockNumber ||
            left.logIndex - right.logIndex
        );
        let ownerAtEvent = "";
        for (const event of property.events) {
          if (event.name === "PropertyRegistered") {
            ownerAtEvent = event.toAddress;
          } else if (event.name === "PropertyOwnershipTransferred") {
            ownerAtEvent = event.toAddress;
          }
          event.ownerAddress = ownerAtEvent;
        }
      })
    );
  }

  ledger.sort(
    (left, right) =>
      left.blockNumber - right.blockNumber || left.logIndex - right.logIndex
  );
  properties.sort(
    (left, right) =>
      right.registeredAt - left.registeredAt ||
      right.registeredAtBlock - left.registeredAtBlock
  );

  return { properties, ledger };
}

export function explorerTxUrl(hash) {
  return `https://testnet.snowtrace.io/tx/${hash}`;
}

export function explorerAddressUrl(address) {
  return `https://testnet.snowtrace.io/address/${address}`;
}

export function friendlyError(error) {
  const visited = new Set();
  const pending = [error];
  const messages = [];

  while (pending.length > 0) {
    const current = pending.shift();
    if (!current || (typeof current !== "object" && typeof current !== "function")) {
      continue;
    }
    if (visited.has(current)) {
      continue;
    }
    visited.add(current);

    if (
      current.code === 4001 ||
      current.code === "4001" ||
      current.code === "ACTION_REJECTED"
    ) {
      return "Transaction was rejected in MetaMask.";
    }
    if (typeof current.reason === "string" && current.reason) {
      return current.reason;
    }
    if (typeof current.shortMessage === "string") {
      messages.push(current.shortMessage);
    }
    if (typeof current.message === "string") {
      messages.push(current.message);
    }
    pending.push(current.error, current.info?.error, current.cause);
  }

  const revertMessage = messages.find((message) =>
    /execution reverted/i.test(message)
  );
  if (revertMessage) {
    return revertMessage.replace(/^.*?execution reverted(?::\s*)?/i, "").trim() ||
      "The contract rejected the transaction.";
  }

  return messages[0] || "An unexpected error occurred.";
}
