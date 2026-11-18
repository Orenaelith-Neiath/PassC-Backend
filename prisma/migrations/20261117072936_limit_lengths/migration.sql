/*
  Warnings:

  - You are about to alter the column `uid` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(16)`.
  - You are about to alter the column `username` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(32)`.
  - You are about to alter the column `email` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(254)`.

*/
-- AlterTable
ALTER TABLE "users" ALTER COLUMN "uid" SET DATA TYPE VARCHAR(16),
ALTER COLUMN "username" SET DATA TYPE VARCHAR(32),
ALTER COLUMN "email" SET DATA TYPE VARCHAR(254);
