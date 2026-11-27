const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

const EXPECTED_CHAIN_ID = 43113;
const EXPECTED_CURRENCY = "AVAX";
const PRIVATE_KEY_REGEX = /^(0x)?[0-9a-fA-F]{64}$/;

/**
 * Validates that the configured network and required environment variables
 * match Avalanche Fuji C-Chain before attempting any deployment.
 */
function validateDeploymentConfig() {
  const configuredChainId = hre.network.config.chainId;
  if (configuredChainId !== EXPECTED_CHAIN_ID) {
    throw new Error(
      `Refusing to deploy: expected chain ID ${EXPECTED_CHAIN_ID} (Avalanche Fuji), but got ${configuredChainId ?? "unknown"} on network "${hre.network.name}".`
    );
  }

  const missingVars = [];
  if (!process.env.FUJI_RPC_URL || !process.env.FUJI_RPC_URL.trim()) {
    missingVars.push("FUJI_RPC_URL");
  }
  if (!process.env.PRIVATE_KEY || !process.env.PRIVATE_KEY.trim()) {
    missingVars.push("PRIVATE_KEY");
  }

  if (missingVars.length > 0) {
    throw new Error(
      `Refusing to deploy: missing required environment variable(s): ${missingVars.join(", ")}. Supply PRIVATE_KEY as a runtime process environment variable (do not store it in .env).`
    );
  }

  const trimmedPrivateKey = process.env.PRIVATE_KEY.trim();
  if (!PRIVATE_KEY_REGEX.test(trimmedPrivateKey) || /^(0x)?0{64}$/.test(trimmedPrivateKey)) {
    throw new Error(
      "Refusing to deploy: PRIVATE_KEY must be a valid non-zero 32-byte hexadecimal string."
    );
  }
}

/**
 * Verifies the live RPC provider chain ID and returns the confirmed network details.
 */
async function verifyProviderChainId() {
  const providerNetwork = await hre.ethers.provider.getNetwork();
  const liveChainId = Number(providerNetwork.chainId);

  if (liveChainId !== EXPECTED_CHAIN_ID) {
    throw new Error(
      `Refusing to deploy: RPC provider returned chain ID ${liveChainId}, expected ${EXPECTED_CHAIN_ID} (Avalanche Fuji).`
    );
  }

  return liveChainId;
}

/**
 * Persists deployment metadata under deployments/fuji.json.
 */
function saveDeploymentInfo(deploymentInfo) {
  const deploymentsDir = path.resolve(__dirname, "..", "deployments");
  fs.mkdirSync(deploymentsDir, { recursive: true });

  const outputPath = path.join(deploymentsDir, "fuji.json");
  fs.writeFileSync(outputPath, JSON.stringify(deploymentInfo, null, 2) + "\n", "utf8");
  return outputPath;
}

async function main() {
  validateDeploymentConfig();
  const chainId = await verifyProviderChainId();

  const [deployer] = await hre.ethers.getSigners();
  if (!deployer) {
    throw new Error("Refusing to deploy: no deployer signer is configured for this network.");
  }

  const deployerAddress = await deployer.getAddress();

  console.log(`Network: ${hre.network.name}`);
  console.log(`Chain ID: ${chainId}`);
  console.log(`Deployer Address: ${deployerAddress}`);
  console.log("Deploying Patwari...");

  const Patwari = await hre.ethers.getContractFactory("Patwari", deployer);
  const patwari = await Patwari.deploy();
  await patwari.waitForDeployment();

  const deploymentTx = patwari.deploymentTransaction();
  if (!deploymentTx) {
    throw new Error("Deployment transaction was not returned by provider.");
  }

  const receipt = await deploymentTx.wait(1);
  const contractAddress = await patwari.getAddress();
  const txHash = deploymentTx.hash;

  console.log(`Patwari Contract Address: ${contractAddress}`);
  console.log(`Deployment Transaction Hash: ${txHash}`);

  const deploymentInfo = {
    contractName: "Patwari",
    network: hre.network.name,
    chainId,
    currency: EXPECTED_CURRENCY,
    deployer: deployerAddress,
    contractAddress,
    transactionHash: txHash,
    blockNumber: receipt ? receipt.blockNumber : null,
    deployedAt: new Date().toISOString(),
  };

  const savedPath = saveDeploymentInfo(deploymentInfo);
  console.log(`Deployment info saved to: ${path.relative(process.cwd(), savedPath)}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
