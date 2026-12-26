# Web API

All authenticated routes accept an HS256 JWT in `Authorization: Bearer <token>` or
the `duys_session` cookie. Tokens must have a UUID user ID in `sub` and an `exp`
Unix timestamp; roles are loaded from the database, not trusted from token claims.
The application's email/password and verified Google sign-in routes issue these
tokens with `NEXTAUTH_SECRET`. Native clients receive a bearer token only when they
identify themselves with the mobile-client header.

| Route | Methods | Access |
| --- | --- | --- |
| `/api/auth/signup` | POST | Public; new passwords require at least 8 characters |
| `/api/auth/login` | POST | Public |
| `/api/auth/google` | POST | Public; verified Google ID token |
| `/api/auth/google/start` | GET | Public; browser OAuth initiation |
| `/api/auth/google/callback` | GET | Public; OAuth callback |
| `/api/auth/me` | GET | User |
| `/api/onboarding` | POST | User |
| `/api/onboarding/country` | PATCH | User |
| `/api/mining/session` | GET | User; current session and account balances |
| `/api/mining/start` | POST | User |
| `/api/mining/claim` | POST | User |
| `/api/mining/tasks` | GET | User; open tasks and completion state |
| `/api/mining/tasks/complete` | POST | User; exact HTTPS reference-link match |
| `/api/ads/ssv` | POST | Provider HMAC |
| `/api/leaderboards` | GET | Public |
| `/api/referrals` | GET, PATCH | User |
| `/api/kyc` | GET, POST | User |
| `/api/kyc/evidence` | POST | User; presigned private upload |
| `/api/kyc/evidence/complete` | POST | User |
| `/api/kyc/submit` | POST | User |
| `/api/admin/kyc` | GET, POST | `OPS_MODERATOR` or `SUPER_ADMIN` |
| `/api/admin/kyc/evidence/[evidenceId]` | GET | `OPS_MODERATOR` or `SUPER_ADMIN`; short-lived access URL |
| `/api/admin/tasks` | GET, POST | `SUPER_ADMIN` |
| `/api/admin/tasks/[taskId]` | PATCH | `SUPER_ADMIN` |
| `/api/cron/kyc-retention` | GET | `CRON_SECRET` bearer token |
| `/api/wallet/challenge` | POST | User |
| `/api/wallet/verify` | POST | User |
| `/api/claims/prepare` | POST | User |
| `/api/admin/config` | GET, POST, PATCH, DELETE | Admin; writes require `SUPER_ADMIN` |
| `/api/admin/environment` | GET | `SUPER_ADMIN`; configured status only, no values |
| `/api/admin/tokenomics/reserve` | GET | `SUPER_ADMIN`; live read-only BSC token/claim contract details |
| `/api/admin/audit` | GET | `OPS_MODERATOR` or `SUPER_ADMIN` |

Mining start and claim requests require an `idempotencyKey`. Mining tasks can be completed once per onboarded user; a failed link comparison
creates no completion and can be retried after the task is performed and the matching
reference URL is submitted. Rewards go to the verified balance for KYC-approved users
and to the unverified balance otherwise.
The rewarded-ad webhook
signature is HMAC-SHA256 over the UTF-8 JSON array `[provider, providerTxId, sessionId]`;
the application no longer uses a third-party KYC callback. Applicants consent to or decline
biometric screening, create a draft at `POST /api/kyc`, upload ID/selfie evidence directly to private R2 using short-lived
presigned URLs, and submit for automated screening or manual review. A consented submission
triggers one bounded Node.js screening task in the Vercel application after the response;
there is no persistent worker or screening poller. Screening failure or timeout routes the
case to manual review. Every final KYC decision is made by an authorized human reviewer.

The `SUPER_ADMIN` platform-controls page opens/closes claim preparation and new KYC
applications. Closing KYC prevents draft creation, new upload URLs, and submission;
review of already-submitted cases continues. Mining tasks are managed in the admin
tasks page. A task reward is credited once per user after the submitted HTTPS URL
matches the administrator's reference URL; this URL comparison does not verify that
the user actually followed, read, reacted, or shared the linked content.
The settings page edits validated database-backed runtime values and only reports
whether selected Vercel environment variables are present. Secret values remain in
Vercel and are not returned by the environment-status endpoint.

Tokenomics proposal percentages and vesting assumptions are editable under
`/admin/settings`; proposed allocation percentages must total 100. The community
reward cap is enforced before session, referral, ad, and task credits are recorded,
and cannot exceed the configured community allocation. The cumulative claim
authorization cap is enforced before a new signature is prepared. Both caps are
serialized with reward and claim writes and recorded in the admin audit log.
`/api/admin/tokenomics/reserve` reads the configured token balance, claim contract
signer, backend signer-key match, configured treasury address, and cumulative
claimed amount from the configured BSC RPC. This display is read-only; it does
not reserve or transfer tokens, and does not replace independent treasury
reconciliation.

The browser uploads directly to R2, so configure bucket CORS for the exact production
web origin, `PUT`, `Content-Type`, and `x-amz-meta-sha256`. Do not enable public object
access. Store the pinned YuNet and SFace model files in the same private bucket and set
their object keys in `KYC_YUNET_MODEL_KEY` and `KYC_SFACE_MODEL_KEY`. The app verifies each
model's SHA-256 digest before creating the ONNX sessions. Configure `KYC_ENCRYPTION_KEY`
as a stable base64-encoded 32-byte key for face templates and set `CRON_SECRET` for the
retention cleanup cron.

Wallet challenges are one-use EIP-191 messages for externally owned accounts. Claim
preparation reserves the verified balance and returns a server signature and exact
message; chain submission and contract-specific verification are intentionally left
to the client/contract integration.
