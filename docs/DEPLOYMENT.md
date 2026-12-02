# Deployment and verification

**Network** GenLayer Studionet, chain ID 61999

**Contract** `0x6aB8E351a2365E17C524977B19B21E2e3704A2a7`

The contract was deployed with the GenLayerJS SDK over the hosted Studio RPC. The SHA-256 of the on-chain source matches the Python file in this package. [GenLayer Studio](https://studio.genlayer.com/contracts?import-contract=0x6aB8E351a2365E17C524977B19B21E2e3704A2a7) · [Contract explorer](https://explorer-studio.genlayer.com/address/0x6aB8E351a2365E17C524977B19B21E2e3704A2a7)

## Finalized transactions

- [Deployment](https://explorer-studio.genlayer.com/tx/0x8edee3d3aebe31c357a71a48377633cc047dfa49a091557a471b5e2dfb97ca69)
- [Affiliation correction](https://explorer-studio.genlayer.com/tx/0x9b49fbaa8e94745fe35a774f401d76ae953cff724a8037c6af43ff0d09e54133)
- [Study correction](https://explorer-studio.genlayer.com/tx/0x8d3a403913454995c657ad7fb4a003379d542e377e279782d75ef70b72f17405)
- [Publisher retraction](https://explorer-studio.genlayer.com/tx/0x40ac77f0e4acea130bf6870f041ded2e0598a0e4c126fafc7cd7a079d9231960)
- [Browser wallet flow](https://explorer-studio.genlayer.com/tx/0x13cb15356f0a98d0ed3008d2fccea60703b04e8ef1f91d23d14f555ace75cf9d)

The [deployment proof](../verification/studionet.json) contains the record IDs, reports and fingerprints. The [wallet proof](../verification/wallet-smoke.json) records a finalized write from the application's EIP-1193 flow using a disposable Studionet signer. The desktop and mobile layouts, live verification and JSON download were also checked in Chromium.

## Reproduce the verification

Use Node.js 22.12+ and run `npm ci`.

```sh
npm run verify:live
```

The verifier compares local and deployed source bytes, checks finalized receipts and report fingerprints, and fetches the external evidence again. If your environment requires an HTTPS proxy, use Node 24 and run `node --use-env-proxy scripts/verify-live.mjs`. A changed upstream notice will surface as a verification mismatch for a historical snapshot. The browser verifies a historical report against the finalized chain state.

## Deploy another instance

In GenLayer Studio, upload `contracts/correction_desk.py` and deploy with the empty constructor. Append `?contract=0x…` to the app URL to use your deployment. [Studio deployment guide](https://docs.genlayer.com/developers/intelligent-contracts/tools/genlayer-studio/deploying-contract)

To replay the real cases on a fresh instance using a faucet-funded disposable signer, run:

```sh
node scripts/studionet-demo.mjs local-deployment
```

Reuse the same output directory to resume an interrupted run. The directory contains a wallet key for the disposable signer. Keep that directory local. Put a new, verified proof in `verification/studionet.json` and rebuild the bundled frontend to distribute your own demo.
