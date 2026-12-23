# $DUYS Cloud Rewards Ecosystem

Monorepo for the $DUYS server-side cloud rewards platform.

> This application tracks server-side rewards sessions. It does not perform on-device cryptocurrency mining.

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

## Vercel deployment

1. Import the repository as a Vercel project.
2. Set the project root directory to `apps/web`.
3. Configure environment variables from `apps/web/.env.example`.
4. Use PostgreSQL on Neon, Supabase, or another managed PostgreSQL provider.
5. Use a Vercel-compatible Redis provider and set `REDIS_URL`.
6. Build with:

   ```powershell
   npm install
   npm run build --workspace=@duys/web
   ```

7. Apply migrations to the production database before deployment:

   ```powershell
   npx prisma migrate deploy --schema apps/web/prisma/schema.prisma
   npm run db:seed
   ```

8. Configure the ad and KYC provider webhook URLs:

   - Ad verification: `/api/ads/ssv`
   - KYC callback: `/api/kyc/webhook`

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