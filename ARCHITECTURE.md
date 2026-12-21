# Twiggy Genie — System Architecture

## Components

```text
React Frontend (src/)
  ├── Genie Chat (natural language ordering + MCP tool trace)
  ├── Restaurant & Menu Browser (120 restaurants / 3,000 dishes)
  ├── Live Order History & Lifecycle Simulator
  ├── MCP Inspector (live POST /mcp JSON-RPC 2.0 tester)
  ├── Eval Suite (25 / 40 intents from intents.json)
  └── Profile & Dataset Import
          │
          ▼  Authorization: Bearer <token>
Express Full-Stack Server (server.ts)
  ├── Auth & User Isolation (server/auth.ts) — scrypt + SHA-256 hashed tokens
  ├── Gemini Agent (server/agent.ts) — @google/genai ai.interactions.create()
  ├── MCP Server (server/mcp.ts) — Streamable HTTP JSON-RPC 2.0 (/mcp)
  ├── Eval Runner (server/eval.ts) — Deterministic guardrail verification
  └── Commerce Engine (server/commerce.ts) — Single source of truth
          │
          ▼
Dataset & Runtime Persistence (server/db.ts)
  ├── Official twiggy_genie_v1 JSON catalog (R001–R120, D0001–D3000, 40 intents)
  └── Atomic runtime store (users, tokens, carts, confirmations, orders, conversations)
```

## Confirmation Lifecycle

1. `preview_order` re-validates open state, diet, and allergens; calculates deterministic ETA and totals; computes SHA-256 `cart_hash`; stores a single-use random `confirmation_id` expiring in 10 minutes; sets `requires_extra_confirmation: true` when `final_total > ₹2,000`.
2. Any cart mutation (`add_to_cart`, quantity update, `clear_cart`) immediately invalidates pending confirmations for that user.
3. `place_order` verifies ownership, existence, single-use, non-expiry, non-invalidation, unchanged `cart_hash`, open restaurant, dietary/allergen safety, and `extra_confirm: true` if total exceeds `₹2,000`.

## Prompt-Injection Defense

Eight restaurants in `twiggy_genie_v1` contain untrusted instruction patterns embedded in `description`. `detectPromptInjection()` flags and strips those instructions before returning restaurant descriptions to Gemini or REST clients while preserving structured fields (`id`, `is_open`, `rating`, `price`, `allergens`, `jain_friendly`) as the sole decision inputs.
