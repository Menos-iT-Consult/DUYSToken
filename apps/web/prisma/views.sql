CREATE MATERIALIZED VIEW IF NOT EXISTS mv_individual_leaderboard AS
SELECT
  id,
  "displayName" AS display_name,
  "countryCode" AS country_code,
  "totalMined" AS total_mined,
  "verifiedBalance" AS verified_balance,
  ROW_NUMBER() OVER (
    ORDER BY "totalMined" DESC, id ASC
  )::BIGINT AS rank
FROM "User"
WHERE "isBanned" = FALSE
ORDER BY "totalMined" DESC, id ASC;

CREATE UNIQUE INDEX IF NOT EXISTS mv_individual_leaderboard_id_idx
ON mv_individual_leaderboard(id);

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_country_leaderboard AS
SELECT
  "countryCode" AS country_code,
  SUM("totalMined") AS total_mined,
  COUNT(*)::BIGINT AS user_count,
  COUNT(*) FILTER (WHERE "isMining")::BIGINT AS active_miners_count,
  AVG("totalMined") AS avg_per_user
FROM "User"
WHERE "isBanned" = FALSE
  AND "countryCode" IS NOT NULL
GROUP BY "countryCode"
ORDER BY SUM("totalMined") DESC;

CREATE UNIQUE INDEX IF NOT EXISTS mv_country_leaderboard_country_idx
ON mv_country_leaderboard(country_code);
