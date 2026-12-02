# CorrectionDesk

CorrectionDesk helps evidence-review teams maintain a bibliography after publication. Enter a PLOS ONE **notice DOI**. GenLayer validators independently retrieve the Crossref publisher update relation and the PLOS notice body, agree on the canonical evidence, and record a verifiable editorial route.

## Try the application

From the extracted project, run the bundled frontend:

```sh
python3 -m http.server 4185 --directory dist
```

Open http://127.0.0.1:4185. The finalized examples are available without a wallet.

- **Educational inequality correction** changes an author affiliation. The recorded route is **Metadata only**.
- **Social heuristics correction** corrects study details, including participant counts. The recorded route is **Recheck evidence**, regardless of whether the notice says the overarching findings are unchanged.
- **Publisher retraction** records a publisher-registered retraction link. The route is **Retracted**.

Open **Publisher notice text** to see the preserved evidence and links to the original DOI, publisher and Crossref. **Verify on Studionet** recomputes fingerprints and checks the finalized record. **Export report** downloads the record with its contract address and chain ID. **Load recent reviews** lists finalized reports. To share a particular notice, append `?notice=10.1371/journal.pone.0316746` to the app URL.

## Submit a real notice

1. Find the DOI of the correction, retraction or expression of concern itself. The original paper DOI is recorded separately.
2. Enter the DOI under **Check a notice DOI**. **Find reviewed DOI** is a read-only lookup.
3. Choose **Review notice** to start a fresh evidence check. Connect an EIP-1193 wallet on Studionet and approve the quoted test GEN deposit. The app retains a pending transaction and offers **Check status**.
4. Open the finalized record. The report records the sources and reviewer. The team's evidence workflow determines its next action.

## Development and checks

Node 22.12+ and Python 3.12 are supported. For environments that require Node's built-in HTTPS proxy handling, use Node 24 with `--use-env-proxy`.

```sh
npm ci
npm test
npm run dev
npm run build
node --use-env-proxy scripts/verify-live.mjs

python3.12 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
python -m pytest tests -q
genvm-lint check contracts/correction_desk.py
```

[Deployment and receipt evidence](docs/DEPLOYMENT.md) · [Architecture and operating boundaries](docs/ARCHITECTURE.md) · [Research and case selection](docs/RESEARCH.md)

The product logo is in `public/logo.png`. The header and favicon use the smaller `public/brand.png`.
