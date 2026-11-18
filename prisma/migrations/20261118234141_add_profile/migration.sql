-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'NA');

-- CreateTable
CREATE TABLE "profiles" (
    "userId" TEXT NOT NULL,
    "realName" VARCHAR(100),
    "alias" VARCHAR(50),
    "birthDate" DATE,
    "gender" "Gender",
    "description" VARCHAR(500),
    "profileImage" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
