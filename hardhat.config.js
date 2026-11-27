const fs = require("fs");
const path = require("path");
require("@nomicfoundation/hardhat-toolbox");

const FUJI_DEFAULT_RPC_URL = "https://api.avax-test.network/ext/bc/C/rpc";
const FUJI_CHAIN_ID = 43113;

function loadDotEnv(envPath = path.resolve(__dirname, ".env")) {
  if (!fs.existsSync(envPath)) {
    return;
  }

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim().replace(/^export\s+/, "");
    // Never load PRIVATE_KEY from .env; it must be supplied in the runtime process environment.
    if (key === "PRIVATE_KEY") {
      continue;
    }

    let value = line.slice(eqIndex + 1).trim();

    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env) || process.env[key] === "") {
      process.env[key] = value;
    }
  }
}

function normalizePrivateKey(rawKey) {
  if (!rawKey || typeof rawKey !== "string") {
    return null;
  }
  const trimmed = rawKey.trim();
  if (!/^(0x)?[0-9a-fA-F]{64}$/.test(trimmed) || /^(0x)?0{64}$/.test(trimmed)) {
    return null;
  }
  return trimmed.startsWith("0x") ? trimmed : `0x${trimmed}`;
}

loadDotEnv();

const fujiRpcUrl = (process.env.FUJI_RPC_URL || "").trim() || FUJI_DEFAULT_RPC_URL;
const fujiPrivateKey = normalizePrivateKey(process.env.PRIVATE_KEY);

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.24",
  networks: {
    // Avalanche Fuji C-Chain (Currency: AVAX)
    fuji: {
      url: fujiRpcUrl,
      chainId: FUJI_CHAIN_ID,
      accounts: fujiPrivateKey ? [fujiPrivateKey] : [],
    },
  },
};
