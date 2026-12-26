# $DUYS Cloud Rewards Ecosystem

Monorepo for the $DUYS server-side cloud rewards platform.

> This application tracks server-side rewards sessions. It does not perform on-device cryptocurrency mining.

## Project documents

These are discussion drafts; proposed token allocations and roadmap milestones
are not approved launch commitments:

- [DUYS Whitepaper](./docs/whitepaper.md)
- [Roadmap](./docs/roadmap.md)
- [Tokenomics](./docs/tokenomics.md)

## Structure

```text
apps/
  web/       Next.js companion site, user portal, admin dashboard, and API
  mobile/    Expo React Native application
packages/
  shared/    Zod schemas, API types, configuration registry, and reward math
  contracts/ BNB Smart Chain Solidity contracts and Hardhat tooling
```

## Development

```powershell
npm install
npm run dev
```

Copy `.env.example` to `.env.local` before running the web app.

## Phase 1 and 2 setup

1. Start PostgreSQL and Redis.
2. Set `DATABASE_URL`, `REDIS_URL`, and the required `SUPER_ADMIN_*` values.
3. Install dependencies:

   ```powershell
   npm install
   ```

4. Generate Prisma Client:

   ```powershell
   npx prisma generate --schema apps/web/prisma/schema.prisma
   ```

5. Apply the initial database migration:

   ```powershell
   npm run db:migrate
   ```

6. Seed configuration and the initial administrator:

   ```powershell
   npm run db:seed
   ```

The runtime configuration engine is Redis-cached and invalidates `duys:system-config`
whenever an admin changes a database-backed setting.

The authentication page is available at `/auth`. New accounts are created with
email and password, then complete onboarding with a display name, country, and
optional referral code. Login and signup sessions are signed, stored in an
HttpOnly cookie in the browser, and use the database-backed
`auth_session_duration_hours` setting. The Expo app stores its bearer token using
the platform secure store. Seed the database before enabling account creation.

Google web sign-in requires `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the
deployment environment and the matching callback URL
`https://<your-domain>/api/auth/google/callback` registered with Google. For
Expo native sign-in, configure the three `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID` values
in EAS and the matching `GOOGLE_IOS_CLIENT_ID` and
`GOOGLE_ANDROID_CLIENT_ID` audiences on the server. Client IDs are not secrets;
OAuth client secrets stay server-side.

## Vercel deployment

1. Import the repository as a Vercel project.
2. Keep the project root directory at the repository root (`.`). The root
   `vercel.json` builds the `@duys/web` workspace and configures the KYC retention
   cron; setting the root to `apps/web` bypasses that monorepo configuration.
3. Configure environment variables from `apps/web/.env.example`.
4. Use PostgreSQL on Neon, Supabase, or another managed PostgreSQL provider.
5. Use a Vercel-compatible Redis provider and set `REDIS_URL`.
6. Build with:

   ```powershell
   npm ci --workspace=@duys/web --include-workspace-root --include=dev
   npm run build --workspace=@duys/web
   ```

7. Apply migrations to the production database before deployment:

   ```powershell
   npx prisma migrate deploy --schema apps/web/prisma/schema.prisma
   npm run db:seed
   ```

   The migrations provision required reward-budget settings when absent without
   overwriting admin-configured values. Rerun the seed command after deploying
   other runtime-setting additions; it inserts newly introduced defaults while
   preserving values already configured in the database.

   The mining-task migration adds administrator-managed social tasks and opens the
   KYC gate by default. Use `/admin/settings` to open or close claims and new KYC
   applications, and `/admin/tasks` to publish tasks and configure each reward.
   Task rewards are credited once per user after an exact normalized reference-link
   match. This link check does not verify the social action itself.
   `/admin/settings` also provides validated controls for database-backed runtime
   settings. Its environment panel reports only whether selected Vercel variables
   are present; secret values remain in Vercel and are not editable in the app.

8. Configure the ad provider webhook:

   - Ad verification: `/api/ads/ssv`

9. Configure the private KYC workflow:

   - Create a private R2 bucket with public access disabled.
   - Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME` in Vercel.
   - Store the OpenCV Zoo [YuNet](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet) `face_detection_yunet_2023mar.onnx` and [SFace](https://github.com/opencv/opencv_zoo/tree/main/models/face_recognition_sface) `face_recognition_sface_2021dec.onnx` model files in the private bucket at the object keys set by `KYC_YUNET_MODEL_KEY` and `KYC_SFACE_MODEL_KEY`. The Vercel Node runtime verifies pinned SHA-256 digests before loading them. YuNet is MIT-licensed; SFace is Apache-2.0-licensed. Do not make model or evidence objects public.
   - Set an R2 CORS rule allowing the production web origin to `PUT` image content types and `x-amz-meta-sha256` headers. Do not allow public `GET`.
   - Set a high-entropy `CRON_SECRET`; Vercel Cron invokes `/api/cron/kyc-retention` with that bearer token.
   - Set `kyc_consent_version` and screening thresholds in the database-backed system config.
   - Configure `KYC_ENCRYPTION_KEY` as base64-encoded random 32-byte key material and keep it stable for existing face templates. Configure `KYC_ENCRYPTION_KEY_VERSION` and change it only as part of a planned template re-encryption.
   - Screening runs as an event-triggered Next.js after-response task when a consented application is submitted. The configured 30-second function limit applies; missing models, integrity failures, and analysis errors route to manual review.
   - Review the model license and biometric privacy requirements for your jurisdictions before enabling consent-based screening. `CLEAR` is only a screening signal; every approval/rejection requires a reviewer.
   - Review and apply KYC migration before enabling submissions.

9. Refresh materialized views with the configured interval:

   ```sql
   REFRESH MATERIALIZED VIEW CONCURRENTLY mv_individual_leaderboard;
   REFRESH MATERIALIZED VIEW CONCURRENTLY mv_country_leaderboard;
   ```

## BSC Testnet

1. Fund a deployment wallet with testnet BNB.
2. Set `BSC_RPC_URL`, `BSC_CHAIN_ID`, and `DEPLOYER_PRIVATE_KEY`.
3. Deploy contracts:

   ```powershell
   npm run deploy:testnet --workspace=@duys/contracts
   ```

4. Configure the deployed contract addresses and claim signer key in Vercel.
5. Keep signer private keys server-side and never expose them to web or mobile clients.

## BSC Mainnet release gate

Mainnet deployment is intentionally locked until the contract, treasury, claim-signer,
security, and legal reviews are complete. Do not enable mainnet claims or fund a
production claim contract before those reviews. The deployment script requires
`DUYS_MAINNET_RELEASE_APPROVED=true` in addition to the normal deployment settings.

## Expo EAS

1. Set `EXPO_PUBLIC_API_URL` to the Vercel production origin.
2. Install EAS CLI and configure the app:

   ```powershell
   npm install -g eas-cli
   eas login
   eas build:configure --project-dir apps/mobile
   ```

3. Create iOS and Android builds:

   ```powershell
   eas build --platform ios --profile production --project-dir apps/mobile
   eas build --platform android --profile production --project-dir apps/mobile
   eas submit --platform ios --project-dir apps/mobile
   eas submit --platform android --project-dir apps/mobile
   ```