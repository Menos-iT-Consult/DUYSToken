# Web API

All authenticated routes accept an HS256 JWT in `Authorization: Bearer <token>` or
the `duys_session` cookie. Tokens must have a UUID user ID in `sub` and an `exp`
Unix timestamp; roles are loaded from the database, not trusted from token claims.
The host application's authentication provider is responsible for issuing these
tokens with `NEXTAUTH_SECRET`.

| Route | Methods | Access |
| --- | --- | --- |
| `/api/onboarding` | POST | User |
| `/api/onboarding/country` | PATCH | User |
| `/api/mining/start` | POST | User |
| `/api/mining/claim` | POST | User |
| `/api/ads/ssv` | POST | Provider HMAC |
| `/api/leaderboards` | GET | Public |
| `/api/referrals` | GET, PATCH | User |
| `/api/kyc` | GET, POST | User |
| `/api/kyc/webhook` | POST | Provider HMAC |
| `/api/wallet/challenge` | POST | User |
| `/api/wallet/verify` | POST | User |
| `/api/claims/prepare` | POST | User |
| `/api/admin/config` | GET, POST, PATCH, DELETE | Admin; writes require `SUPER_ADMIN` |
| `/api/admin/audit` | GET | `OPS_MODERATOR` or `SUPER_ADMIN` |

Mining start and claim requests require an `idempotencyKey`. The rewarded-ad webhook
signature is HMAC-SHA256 over the UTF-8 JSON array `[provider, providerTxId, sessionId]`;
the KYC callback signature is over `[userId, providerRef, status]`. Send either as a hex digest, optionally
prefixed with `sha256=`, using the corresponding provider secret environment variable.

Wallet challenges are one-use EIP-191 messages for externally owned accounts. Claim
preparation reserves the verified balance and returns a server signature and exact
message; chain submission and contract-specific verification are intentionally left
to the client/contract integration.
