/*
  Warnings:

  - You are about to drop the column `provider` on the `UserToken` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_UserToken" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "expiryDate" BIGINT,
    "lastUsedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_UserToken" ("accessToken", "createdAt", "email", "expiryDate", "id", "refreshToken", "updatedAt", "userId") SELECT "accessToken", "createdAt", "email", "expiryDate", "id", "refreshToken", "updatedAt", "userId" FROM "UserToken";
DROP TABLE "UserToken";
ALTER TABLE "new_UserToken" RENAME TO "UserToken";
CREATE INDEX "UserToken_email_idx" ON "UserToken"("email");
CREATE UNIQUE INDEX "UserToken_userId_email_key" ON "UserToken"("userId", "email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
