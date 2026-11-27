# PATWARI Smart Contract

Hardhat project for the **Patwari** property and document registry smart contract (`Solidity 0.8.24`, `Hardhat 2.x`).

## Prerequisites

- Node.js (v18+ recommended; tested on v24)
- npm
- A wallet funded with Avalanche Fuji testnet **AVAX** (for deployment gas fees)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file from `.env.example`:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Verify `.env` contains `FUJI_RPC_URL` (the default public Fuji C-Chain RPC is already provided in `.env.example`):

   ```dotenv
   FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
   ```

   > **Security:** Do **not** store `PRIVATE_KEY` in `.env`, `.env.example`, or any other project file. `.env` is ignored by `.gitignore`, and `hardhat.config.js` reads `PRIVATE_KEY` only from the runtime process environment.

## Compile and Test

Compile the contracts:

```bash
npm run compile
```

Run the full test suite:

```bash
npm test
```

## Avalanche Fuji C-Chain Configuration

The `fuji` network is configured in `hardhat.config.js` with:

- **Network name:** `fuji`
- **RPC URL:** `https://api.avax-test.network/ext/bc/C/rpc` (overridden by `FUJI_RPC_URL`)
- **Chain ID:** `43113`
- **Currency:** `AVAX`

## Deploy to Avalanche Fuji Testnet

When `.env` has `FUJI_RPC_URL` configured and your deployer wallet holds Fuji testnet AVAX, supply `PRIVATE_KEY` **only** as a temporary runtime process environment variable and run deployment:

**Windows PowerShell:**

```powershell
$env:PRIVATE_KEY = Read-Host "Enter deployer private key"
npm run deploy:fuji
Remove-Item Env:PRIVATE_KEY
```

**macOS / Linux (Bash/Zsh):**

```bash
read -rsp "Enter deployer private key: " PRIVATE_KEY && echo
PRIVATE_KEY="$PRIVATE_KEY" npm run deploy:fuji
unset PRIVATE_KEY
```

(`npm run deploy:fuji` runs `npx hardhat run scripts/deploy.js --network fuji`.)

### Deployment Safety Checks

`scripts/deploy.js` enforces the following checks before deploying:

- Refuses to deploy if the target network chain ID is not `43113`.
- Refuses to deploy if `FUJI_RPC_URL` is missing from `.env`/environment or `PRIVATE_KEY` is missing or malformed in the process environment.
- Never prints or logs your private key.

### Deployment Output

Upon confirmation, the script prints the network, chain ID, deployer address, deployed `Patwari` contract address, and transaction hash, and writes the deployment record to:

```text
deployments/fuji.json
```
