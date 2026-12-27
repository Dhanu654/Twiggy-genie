# Twiggy Genie Architecture

## System Architecture

```text
+-----------------------+        +---------------------------------------+
|   React + TypeScript  |        |        External MCP Clients           |
|   (src/, Tailwind)    |        |   (MCP Inspector / Eval Harness)      |
+-----------+-----------+        +-------------------+-------------------+
            | REST + SSE + Bearer                    | Streamable HTTP
            | (in-memory token)                      | POST /mcp + Bearer
            v                                        v
+------------------------------------------------------------------------+
|                        Express Server (server.ts)                      |
|                                                                        |
|  +-----------------------+     +------------------------------------+  |
|  |   REST API Router     |     |   Official MCP SDK Server (/mcp)   |  |
|  |   (backend/routes.ts) |     |   (mcp-server/server.ts)           |  |
|  +-----------+-----------+     +-----------------+------------------+  |
|              |                                   |                     |
|              v                                   |                     |
|  +-----------------------+                       |                     |
|  |  Gemini Genie Agent   |                       |                     |
|  |  (agent/genie.ts)     |                       |                     |
|  +-----------+-----------+                       |                     |
|              |                                   |                     |
|              +----------------+------------------+                     |
|                               v                                        |
|                +-----------------------------+                         |
|                |  Canonical 8-Tool Registry  |                         |
|                |  (agent/tool-registry.ts)   |                         |
|                +--------------+--------------+                         |
|                               v                                        |
|                +-----------------------------+                         |
|                |   Commerce & Safety Core    |                         |
|                |   backend/commerce.ts       |                         |
|                |   backend/safety.ts         |                         |
|                |   backend/auth.ts           |                         |
|                +--------------+--------------+                         |
|                               v                                        |
|                +-----------------------------+                         |
|                |   SQLite (WAL, Foreign Keys)|                         |
|                |   database/db.ts            |                         |
|                +--------------+--------------+                         |
|                               ^                                        |
|                +-----------------------------+                         |
|                |  Simulated Order Lifecycle  |                         |
|                |  backend/simulator.ts (SSE) |                         |
|                +-----------------------------+                         |
+------------------------------------------------------------------------+
```

## Database Schema Relationships

- `users` (1:1) `user_profiles` — stores dietary rule (`veg`, `jain`, `eggetarian`, `nonveg`), allergens, city, address, budget.
- `users` (1:N) `sessions` — stores SHA-256 hashes of issued Bearer tokens with expiration timestamps.
- `users` (1:1) `carts` (1:N) `cart_items` (N:1) `dishes` (N:1) `restaurants`.
- `users` (1:N) `order_confirmations` — single-use confirmation snapshots bound to `cart_version` and SHA-256 `cart_snapshot_hash`.
- `users` (1:N) `orders` (1:N) `order_items` and (1:N) `order_status_history`.
- `users` (1:1) `user_preferences` — non-sensitive preference memory (`favorite_cuisines`, `preferred_spice`, `recent_dish_names`).
- `users` (1:N) `conversation_sessions` — isolated multi-turn chat transcripts and Gemini interaction references.
- `group_carts`, `sample_intents`, `eval_runs`, `dataset_meta`, `audit_logs`.

## Confirmation Security Flow

1. User calls `preview_order` (REST or MCP).
2. Backend re-validates every cart item against restaurant open status, diet/Jain rules, declared allergens, and unknown-allergen policy.
3. Backend computes canonical subtotal, delivery fee, 5% taxes, final total, and simulated ETA.
4. Backend stores a random `cfm_<token>` in `order_confirmations` linked to `user_id`, `cart_version`, SHA-256 `cart_snapshot_hash`, and TTL (`expires_at`).
5. Any subsequent cart change or dietary/allergen profile change immediately marks active confirmations as invalidated.
6. `place_order` succeeds only if the confirmation exists, belongs to the authenticated user, has not been used or invalidated, has not expired, matches the live cart hash, passes a final safety re-check, and (for totals `> ₹2,000`) includes explicit `highValueApproved: true`.

## Safety Guardrails & Prompt Injection Defense

- **Independent enforcement**: Every guardrail runs deterministically inside `backend/safety.ts` and `backend/commerce.ts` regardless of what the LLM suggests.
- **Allergen synonyms**: Matches user allergens against declared allergen lists and dish ingredient text (`peanuts`, `tree nuts`, `dairy`, `gluten`, `eggs`, `soy`, `sesame`, `shellfish`, `fish`).
- **Fail-closed unknown metadata**: Dishes with missing/null allergen metadata are blocked when the user declares any allergen.
- **Untrusted text sanitization**: Restaurant and dish descriptions are scanned and stripped of override directives before reaching the UI or agent, with audit records logged to `audit_logs`.

## Trade-Offs

- **SQLite (`better-sqlite3`)**: Ideal for fast, zero-dependency, reproducible local hackathon deployment with real ACID transactions and foreign keys. For multi-region horizontal scaling, the relational schema translates directly to PostgreSQL.
- **Stateless MCP Streamable HTTP (`sessionIdGenerator: undefined`)**: Guarantees strict per-request Bearer isolation across concurrent evaluation clients without risking cross-user MCP session leakage.
- **Simulated Order Tracking & ETA**: Transparently marked as simulated (`simulatedTracking: true`, `simulatedEstimate: true`) instead of fabricating GPS coordinates.
