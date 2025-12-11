-- AlterTable
ALTER TABLE "Addon" ADD COLUMN     "features" JSONB,
ADD COLUMN     "systemName" TEXT;

-- AlterTable
ALTER TABLE "SubscriptionPlan" ADD COLUMN     "features" JSONB,
ADD COLUMN     "systemName" TEXT;
