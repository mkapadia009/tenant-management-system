-- CreateEnum
CREATE TYPE "CommissionModel" AS ENUM ('PER_TRANSACTION', 'DEAL_CLOSURE');

-- CreateEnum
CREATE TYPE "CommissionType" AS ENUM ('FLAT_PERCENTAGE', 'FLAT_FEE', 'TIERED_PERCENTAGE', 'TIERED_FEE');

-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "companyName" TEXT,
ADD COLUMN     "logo" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'ACTIVE';

-- CreateTable
CREATE TABLE "CommissionConfig" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "model" "CommissionModel" NOT NULL,
    "type" "CommissionType" NOT NULL,
    "flatRate" DECIMAL(65,30),
    "triggerThreshold" DECIMAL(65,30),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommissionConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommissionSlab" (
    "id" TEXT NOT NULL,
    "configId" TEXT NOT NULL,
    "minAmount" DECIMAL(65,30) NOT NULL,
    "maxAmount" DECIMAL(65,30),
    "value" DECIMAL(65,30) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommissionSlab_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CommissionConfig_clientId_key" ON "CommissionConfig"("clientId");

-- AddForeignKey
ALTER TABLE "CommissionConfig" ADD CONSTRAINT "CommissionConfig_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionSlab" ADD CONSTRAINT "CommissionSlab_configId_fkey" FOREIGN KEY ("configId") REFERENCES "CommissionConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE;
