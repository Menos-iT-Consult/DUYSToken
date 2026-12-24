CREATE UNIQUE INDEX "User_oauthProvider_oauthSubject_key"
  ON "User"("oauthProvider", "oauthSubject");
