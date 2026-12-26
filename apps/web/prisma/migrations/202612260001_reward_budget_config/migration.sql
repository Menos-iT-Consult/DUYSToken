INSERT INTO "SystemConfig" (
  "key",
  "valueJson",
  "valueType",
  "category",
  "description",
  "updatedAt"
)
VALUES
  (
    'community_reward_cap_duys',
    '550000000'::jsonb,
    'number',
    'Tokenomics',
    'Hard lifetime cap for all platform reward credits across mining, referrals, ads, and tasks; cannot exceed the configured community allocation.',
    CURRENT_TIMESTAMP
  ),
  (
    'claim_budget_cap_duys',
    '550000000'::jsonb,
    'number',
    'Tokenomics',
    'Cumulative lifetime cap on signed claim authorizations. Must not exceed verified tokens funded to the claim contract; this setting does not read chain balance.',
    CURRENT_TIMESTAMP
  )
ON CONFLICT ("key") DO NOTHING;
