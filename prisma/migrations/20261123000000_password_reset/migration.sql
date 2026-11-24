CREATE TABLE "PasswordReset" (
    "memberId" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("memberId"),
    CONSTRAINT "PasswordReset_memberId_fkey" FOREIGN KEY ("memberId")
        REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "PasswordReset_digest_key" ON "PasswordReset"("digest");
