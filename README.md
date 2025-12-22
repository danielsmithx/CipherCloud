# CipherCloud

CipherCloud is an end-to-end encrypted messaging dApp built around Zama's FHEVM. It allows a sender to encrypt a message using a freshly generated EVM address A, share the encrypted payload with a recipient, and deliver the encrypted address A via Zama FHE so only the intended recipient can recover it and decrypt the message.

This repository contains a Hardhat smart contract suite and a React + Vite frontend. The UI reads on-chain data with viem, writes transactions with ethers, and integrates Rainbow for wallet connectivity. The project avoids Tailwind and keeps all frontend configuration in code (no frontend environment variables).

## Problem It Solves

Traditional on-chain messaging exposes message content and metadata. CipherCloud delivers:

- Confidential message content at rest on-chain.
- A key-distribution flow where the address A is itself encrypted with Zama FHE.
- A recipient-controlled decryption path that never relies on off-chain storage, localStorage, or mock data.

## Core Workflow (End-to-End)

1. The sender types a message in the UI.
2. The app generates a random EVM address A.
3. The message is encrypted locally using A.
4. The sender enters the recipient address.
5. The app sends:
   - Recipient address
   - Message encrypted with A
   - Zama-encrypted version of address A
6. The recipient views incoming messages on the UI.
7. The recipient clicks Decrypt to:
   - Decrypt address A via Zama FHE
   - Use A to decrypt the message content

## Advantages

- **On-chain privacy**: Message content remains encrypted while stored and transmitted on-chain.
- **Recipient-controlled decryption**: Only the recipient can recover address A and decrypt the message.
- **No fake data**: All UI state comes from real contract interactions.
- **No localStorage**: Sensitive data is not persisted in the browser.
- **Clear separation of reads and writes**: Reads via viem; writes via ethers.
- **Wallet-first UX**: Rainbow provides consistent wallet selection and connection behavior.

## Tech Stack

- **Smart contracts**: Solidity + Hardhat
- **Privacy layer**: Zama FHEVM (see docs in `docs/`)
- **Frontend**: React + Vite
- **Web3**: viem (read), ethers (write), Rainbow (wallets)
- **Package manager**: npm

## Repository Layout

```
contracts/            # Smart contracts
deploy/               # Deployment scripts
tasks/                # Hardhat tasks
test/                 # Hardhat tests
src/                  # Frontend (React + Vite)
deployments/          # Hardhat-deploy artifacts (ABI/address)
docs/                 # Zama-related docs
```

## Requirements

- Node.js v20+
- npm
- A Sepolia-funded private key for deployment
- An Infura API key

## Installation

```bash
# root (contracts + tasks)
npm install

# frontend
cd src && npm install --no-package-lock
```

## Environment Setup (Contracts Only)

Create `.env` in the project root:

```
INFURA_API_KEY=<infura key>
PRIVATE_KEY=<sepolia funded private key>
ETHERSCAN_API_KEY=<optional>
```

Notes:
- The deployment flow uses `process.env.PRIVATE_KEY` (no mnemonic).
- Frontend configuration is in code; do not use frontend environment variables.

## Build and Test

```bash
npm run compile
npm test
```

## Deploy

Local Hardhat deployments are available for contract development, but the frontend is designed to use Sepolia (no localhost network in the UI).

```bash
# local hardhat network (optional)
npx hardhat deploy --network hardhat

# sepolia (requires funded PRIVATE_KEY)
npx hardhat deploy --network sepolia
```

## Frontend Configuration

After deploying to Sepolia:

1. Copy the ABI from `deployments/sepolia/CipherCloud.json`.
2. Update the frontend ABI and deployed address in `src/src/config/contracts.ts`.
3. Start the frontend:

```bash
cd src
npm run dev
```

The UI reads contract data with viem, and sends transactions with ethers.

## Usage Walkthrough

Sender:

1. Connect wallet via Rainbow.
2. Enter a message.
3. Enter the recipient address.
4. Submit to encrypt and send.

Recipient:

1. Connect wallet.
2. View incoming messages.
3. Click Decrypt to recover address A via Zama FHE.
4. Decrypt the message with A.

## Design and Compliance Rules (Project-Specific)

- No Tailwind.
- No frontend environment variables.
- No frontend JSON configuration files.
- No localStorage.
- No localhost network in the UI.
- Contract `view` functions must not depend on `msg.sender`.
- ABI must be taken from `deployments/sepolia`.
- No edits to package.json or .gitignore without explicit approval.

## Testing Notes

- Run `npm test` before Sepolia deployment.
- Ensure task scripts and tests pass prior to deployment.
- Verify the frontend reads from Sepolia and displays real on-chain messages.

## Future Roadmap

- Message pagination and indexed fetching for large inboxes.
- Optional message expiration and pruning logic on-chain.
- Gas optimizations for encrypted payload storage.
- Multi-recipient delivery with per-recipient encrypted address A.
- Better message status tracking (sent, delivered, decrypted).
- UI performance improvements for large message histories.
- Additional wallet UX enhancements and error recovery flows.

## Acknowledgments

CipherCloud is powered by Zama FHEVM and built with a modern Ethereum developer stack.
