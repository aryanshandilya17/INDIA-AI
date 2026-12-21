# Twiggy Genie — AI-Powered Food Ordering over MCP

Built for the **India AI Open** competition by **AccioJob**.

Twiggy Genie is a full-stack AI food-ordering platform combining:

1. **Twiggy Commerce API** (`/api/*`) backed by the official `twiggy_genie_v1` dataset (120 restaurants, 3,000 dishes, 40 sample intents).
2. **Authenticated MCP Server** (`POST /mcp`, Streamable HTTP JSON-RPC 2.0) exposing all 8 required tools with Bearer token auth.
3. **Genie AI Web Application** powered by Google Gemini (`@google/genai` `ai.interactions.create()` with `gemini-helium` function calling).

## Architecture & Shared Logic

All three surfaces share the exact same backend commerce and guardrail layer (`server/commerce.ts`) and dataset/runtime store (`server/db.ts`).

- **ETA formula**: `ETA = prep_minutes + max(8, round(haversine_km * 3.8 + 4))` computed deterministically from city-center coordinates to restaurant `(lat, lng)`.
- **Dataset IDs preserved**: Restaurants `R001`–`R120` and dishes `D0001`–`D3000`.
- **Closed restaurants blocked**: All 9 closed restaurants (`R013`, `R026`, `R039`, `R052`, `R065`, `R078`, `R091`, `R104`, `R117`) reject cart additions and order placements.
- **Safety guardrails enforced in server code**:
  - Allergen blocking (normalizes plurals like `peanuts` → `peanut`).
  - Strict dietary enforcement (`veg`, `jain`, `eggetarian`, `nonveg`; Jain requires `jain_friendly: true`).
  - Prompt-injection sanitizer detects and strips untrusted instruction text from restaurant descriptions before passing records to the LLM.
  - Order confirmation lifecycle: single-use, unpredictable `confirmation_id` bound to user + cart hash, expires in 10 minutes, invalidated on any cart edit.
  - Extra confirmation required when final total exceeds `₹2,000`.
  - Strict user isolation across carts, confirmations, orders, and conversations.

## Mandatory Evaluation Token Contract

```bash
curl -X POST http://localhost:3000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanuts"],"city":"Bangalore","budget":500}'
```

Returns `{ "token": "<unique-bearer-token>", "user": { ... } }`. Use it as `Authorization: Bearer <token>` on `/mcp` and protected `/api/*` routes.

## MCP Tools (`POST /mcp`)

1. `search_restaurants`
2. `get_menu`
3. `add_to_cart`
4. `view_cart`
5. `preview_order`
6. `place_order`
7. `track_order`
8. `cancel_order`

## Environment Variables

See `.env.example`:
- `GEMINI_API_KEY`: Server-side API key used for Gemini function calling in `/api/chat`.
- `APP_URL`: Optional hosted base URL.

## Running Verification & Evals

```bash
npm run lint
npm run build
npx tsx tests/verify_twiggy.ts
```

You can also run the live evaluation suite directly in the UI under **Eval Suite** (25 or all 40 intents from `intents.json`) and test raw JSON-RPC requests in the **MCP Inspector**.
