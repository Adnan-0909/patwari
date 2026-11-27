
import {
  BrowserProvider,
  Contract,
  JsonRpcProvider,
  id,
  getAddress,
} from "ethers";

export const CONTRACT_ADDRESS = "0x71512681f131296888a3907B57e3de273Cb37D22";
const FUJI_CHAIN_ID = "0xa869";
const FUJI_RPC_URL = "https://api.avax-test.network/ext/bc/C/rpc";
const FUJI_NETWORK = {
  chainId: FUJI_CHAIN_ID,
  chainName: "Avalanche Fuji Testnet",
  nativeCurrency: {
    name: "Avalanche",
    symbol: "AVAX",
    decimals: 18,
  },
  rpcUrls: [FUJI_RPC_URL],
  blockExplorerUrls: ["https://testnet.snowtrace.io"],
};

const ABI = [
  "function owner() view returns (address)",
  "function registerProperty(bytes32 propertyId, address propertyOwner)",
  "function registerDocument(bytes32 documentId, bytes32 propertyId, bytes32 documentHash)",
  "function getProperty(bytes32 propertyId) view returns (bytes32 id, address propertyOwner, bytes32 currentDocumentId, uint256 registeredAt)",
  "function getDocument(bytes32 documentId) view returns (bytes32 id, bytes32 propertyId, bytes32 documentHash, uint256 registeredAt, uint8 status)",
  "function verifyDocument(bytes32 documentId, bytes32 uploadedHash) view returns (bool hashMatches, uint8 status)",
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
  return transaction.hash;
}

export async function verifyDocumentOnChain(documentId, sha256Hex) {
  const provider = new JsonRpcProvider(FUJI_RPC_URL);
  const contract = new Contract(CONTRACT_ADDRESS, ABI, provider);
  const [hashMatches, status] = await contract.verifyDocument(
    toBytes32(documentId),
    hashToBytes32(sha256Hex)
  );
  return { hashMatches, status: Number(status) };
}

export async function getPropertyOnChain(propertyId) {
  const provider = new JsonRpcProvider(FUJI_RPC_URL);
  const contract = new Contract(CONTRACT_ADDRESS, ABI, provider);
  const [, propertyOwner, currentDocumentId, registeredAt] =
    await contract.getProperty(toBytes32(propertyId));
  return {
    propertyOwner,
    currentDocumentId,
    registeredAt: Number(registeredAt),
  };
}

export async function getDocumentOnChain(documentIdBytes32) {
  const provider = new JsonRpcProvider(FUJI_RPC_URL);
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
