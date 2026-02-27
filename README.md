# Compliance Agent

Sanctions & PEP exposure intelligence API providing entity screening, ownership chain analysis, and jurisdiction risk assessment.

Built as a [Lucid Agent](https://www.npmjs.com/package/@lucid-agents/core) with paid HTTP endpoints (x402 pattern).

## Endpoints

### `POST /v1/screening/check`

Screen an entity against sanctions and PEP lists.

**Body (JSON):**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `entityName` | string | yes | Name to screen |
| `entityType` | string | no | `individual`, `organization`, `vessel`, `aircraft` |
| `identifiers` | string[] | no | Passport numbers, tax IDs, etc. |
| `addresses` | string[] | no | Known addresses |
| `jurisdictions` | string[] | no | Jurisdictions to focus on |
| `listSources` | string[] | no | Specific lists to screen (defaults to all 8) |

**Example:**

```
POST /v1/screening/check
Content-Type: application/json

{ "entityName": "Ivan Petrov", "entityType": "individual" }
```

```json
{
  "entityName": "Ivan Petrov",
  "entityType": "individual",
  "screening_status": "match",
  "match_confidence": 1.0,
  "risk_level": "critical",
  "matches": [
    {
      "listSource": "ofac_sdn",
      "listedName": "Ivan Petrov",
      "matchScore": 1.0,
      "matchType": "exact",
      "listingDate": "2023-01-15",
      "listingReason": "Sanctions evasion, money laundering"
    }
  ],
  "screened_lists": ["ofac_sdn", "ofac_consolidated", "eu_sanctions", "un_sanctions", "uk_sanctions", "pep_global", "pep_domestic", "interpol_notices"],
  "evidence_bundle": {
    "total_lists_checked": 8,
    "total_matches": 1,
    "highest_match_score": 1.0,
    "recommendation": "block"
  },
  "confidence": { "score": 0.95 },
  "freshness": { "timestampMs": 1709000000, "ageMs": 0, "source": "compliance-oracle" }
}
```

### `GET /v1/screening/exposure-chain`

Trace ownership and beneficial ownership connections.

**Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `entityName` | string | *required* | Entity to trace |
| `ownershipDepth` | number | `3` | Depth of chain traversal (1-5) |

**Example:**

```
GET /v1/screening/exposure-chain?entityName=Petrochemical%20Trading%20Corp&ownershipDepth=3
```

```json
{
  "entityName": "Petrochemical Trading Corp",
  "exposure_chain": [
    {
      "entityName": "Ivan Petrov",
      "entityType": "individual",
      "relationship": "beneficial_owner",
      "screening_status": "match",
      "risk_level": "critical",
      "depth": 1
    }
  ],
  "aggregate_risk": "critical",
  "max_depth_reached": 1,
  "sanctioned_connections": 1,
  "pep_connections": 0,
  "risk_summary": "Petrochemical Trading Corp has 1 connection(s) in ownership chain. Aggregate risk: critical. 1 sanctioned connection(s) found.",
  "confidence": { "score": 0.95 },
  "freshness": { "timestampMs": 1709000000, "ageMs": 0, "source": "compliance-oracle" }
}
```

### `GET /v1/screening/jurisdiction-risk`

Assess risk profiles of one or more jurisdictions.

**Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `jurisdictions` | string | *required* | Comma-separated ISO country codes |

**Example:**

```
GET /v1/screening/jurisdiction-risk?jurisdictions=IR,RU,US
```

```json
{
  "jurisdictions": [
    {
      "code": "IR",
      "risk_level": "critical",
      "sanctions_programs": ["US comprehensive", "EU", "UN"],
      "compliance_notes": "Comprehensive sanctions regime",
      "fatf_status": "blacklist",
      "corruption_index": 25
    },
    {
      "code": "RU",
      "risk_level": "critical",
      "sanctions_programs": ["US sectoral", "EU", "UK"],
      "compliance_notes": "Broad sectoral sanctions",
      "fatf_status": "monitored",
      "corruption_index": 29
    },
    {
      "code": "US",
      "risk_level": "low",
      "sanctions_programs": [],
      "compliance_notes": "Major sanctions issuer",
      "fatf_status": "member",
      "corruption_index": 69
    }
  ],
  "aggregate_risk": "critical",
  "highest_risk_jurisdiction": "IR",
  "risk_summary": "Assessed 3 jurisdiction(s). Aggregate risk: critical. Highest risk: IR.",
  "confidence": { "score": 0.95 },
  "freshness": { "timestampMs": 1709000000, "ageMs": 0, "source": "compliance-oracle" }
}
```

### `GET /health`

Health check endpoint.

## Supported Lists

- OFAC SDN (Specially Designated Nationals)
- OFAC Consolidated
- EU Sanctions
- UN Sanctions
- UK Sanctions
- PEP Global
- PEP Domestic
- Interpol Notices

## Setup

```bash
npm install
```

## Running Tests

```bash
npm test                    # Run all tests
npm run test:contract       # Contract tests only
npm run test:logic          # Logic tests only
npm run test:integration    # Integration tests only
npm run test:quality        # Quality tests only
```

## Test Coverage

- **257 tests** across 19 test files
- **Contract tests** (71): Schema validation, error envelopes, input/output contracts
- **Logic tests** (105): Entity matching, exposure analysis, jurisdiction assessment, risk scoring, caching, confidence
- **Integration tests** (36): Full endpoint handler tests with Hono
- **Quality tests** (45): Freshness, escalation rules, paywall behavior, matching precision

## Running the Agent

```bash
bun run dev    # Development mode (requires bun)
bun run start  # Production mode
```

## Configuration

Copy `.env.example` to `.env` and set:

- `AGENT_NAME` - Agent display name
- `AGENT_VERSION` - Version string
- `PRIVATE_KEY` - Wallet private key for payments
- `CACHE_TTL_MS` - Cache TTL in milliseconds (default: 300000)

## Pricing

| Endpoint | Price |
|----------|-------|
| `/v1/screening/check` | $0.20 |
| `/v1/screening/exposure-chain` | $0.30 |
| `/v1/screening/jurisdiction-risk` | $0.10 |

## Architecture

```
src/
  config.ts              # Risk levels, jurisdictions, pricing, constants
  schemas/
    common.ts            # Shared enums and types (Zod v4)
    check.ts             # Check endpoint schemas
    exposure.ts          # Exposure endpoint schemas
    jurisdiction.ts      # Jurisdiction endpoint schemas
  services/
    cache.ts             # Generic TTL cache
    entity-matcher.ts    # Sanctions database, fuzzy matching, screening
    exposure-analyzer.ts # Ownership chain tracing, risk aggregation
    jurisdiction-assessor.ts # Jurisdiction risk classification
    confidence.ts        # Confidence scoring and freshness
    risk-scorer.ts       # Entity risk calculation, escalation rules
  handlers/
    check.ts             # Check endpoint handler
    exposure.ts          # Exposure endpoint handler
    jurisdiction.ts      # Jurisdiction endpoint handler
  utils/
    errors.ts            # Structured error envelopes
  lib/
    agent.ts             # Lucid agent composition
  index.ts               # Server entry point
tests/
  contract/              # Schema and contract tests
  logic/                 # Business logic unit tests
  integration/           # Full handler integration tests
  quality/               # Freshness, escalation, precision tests
  helpers/               # Test utilities
```

## TaskMarket

- **Task ID:** `0xbebd79422fd86a50d845e59942c7f7c3eb924b7348cf67775f2dc5a5462b42b3`
- **GitHub Issue:** [daydreamsai/lucid-agents#185](https://github.com/daydreamsai/lucid-agents/issues/185)
