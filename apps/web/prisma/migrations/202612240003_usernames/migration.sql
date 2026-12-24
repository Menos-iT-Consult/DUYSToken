ALTER TABLE "User"
  ADD COLUMN "username" VARCHAR(40);

UPDATE "User"
SET "username" = "referralCode";

CREATE UNIQUE INDEX "User_username_key"
  ON "User"("username");
