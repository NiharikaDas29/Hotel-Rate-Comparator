# StayCompare — Hotel Rate Comparator

A minimal full-stack hotel search demo. The React + TypeScript frontend submits searches to an Express API. The API starts a Temporal workflow, which calls two mock supplier endpoints in parallel, retries transient failures and chooses the lowest nightly rate.

## Requirements

- Node.js 20 or later and npm
- Temporal CLI, used to run a local development server. See the [Temporal CLI installation guide](https://docs.temporal.io/develop/run-a-development-server).

## Install

From the repository root:

```powershell
npm install
```

## Run locally

Open four terminals in the repository root and run one command in each:

1. Start the Temporal development server:

   ```powershell
   temporal server start-dev --ui-port 8080
   ```

2. Start the API and mock supplier endpoints:

   ```powershell
   npm run dev:backend
   ```

3. Start the Temporal worker:

   ```powershell
   npm run dev:worker
   ```

4. Start the Vite frontend:

   ```powershell
   npm run dev:frontend
   ```

Open the Vite URL printed in the fourth terminal (normally `http://localhost:5173`). The Temporal UI is available at `http://localhost:8080`.

The backend listens on port `3001`. Its mock supplier endpoints are `GET /supplierA/hotels` and `GET /supplierB/hotels`; hotel search is `POST /api/search-hotels`.

## Verify

```powershell
npm test
npm run build
```

The Jest suite covers cheapest-rate selection, deterministic ties, empty suppliers, partial and total supplier failures, retries, mock responses, and invalid searches.

## Simulate supplier behavior

Set these optional environment variables in the backend terminal before starting it:

- `SUPPLIER_A_BEHAVIOR` / `SUPPLIER_B_BEHAVIOR`: `normal`, `empty`, `error`, or `delay`
- `SUPPLIER_A_DELAY_MS` / `SUPPLIER_B_DELAY_MS`: delay in milliseconds when the matching behavior is `delay`

For example, in PowerShell, make Supplier A unavailable while Supplier B continues to return rates:

```powershell
$env:SUPPLIER_A_BEHAVIOR = "error"
npm run dev:backend
```

To try a timeout, use `delay` and a delay longer than five seconds. Each supplier activity has a five-second attempt timeout, a six-second total schedule-to-close timeout, and up to three attempts.

## Implementation notes and assumptions

- The API and mock suppliers share one Express process; the worker calls the supplier routes over HTTP as real activities.
- Supplier activity calls run concurrently. A failed supplier does not discard the other supplier's result; if both fail, the workflow reports a failure. Empty successful responses produce “No hotels found” when neither supplier has offers.
- Equal prices prefer Supplier A so results are stable.
- Prices are mock nightly rates in USD. Hotels and rates are static; search dates and city are passed through to supplier endpoints but do not alter the mock data.
- Closing the search response cancels its Temporal workflow. Suppliers are local mocks, so no external credentials or services are needed.
