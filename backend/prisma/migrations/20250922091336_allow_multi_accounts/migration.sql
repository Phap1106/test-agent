/*
  Warnings:

  - Made the column `email` on table `UserToken` required. This step will fail if there are existing NULL values in that column.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_UserToken" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'google',
    "email" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "expiryDate" BIGINT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_UserToken" ("accessToken", "createdAt", "email", "expiryDate", "id", "refreshToken", "updatedAt", "userId") SELECT "accessToken", "createdAt", "email", "expiryDate", "id", "refreshToken", "updatedAt", "userId" FROM "UserToken";
DROP TABLE "UserToken";
ALTER TABLE "new_UserToken" RENAME TO "UserToken";
CREATE INDEX "UserToken_userId_idx" ON "UserToken"("userId");
CREATE UNIQUE INDEX "UserToken_userId_email_provider_key" ON "UserToken"("userId", "email", "provider");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
