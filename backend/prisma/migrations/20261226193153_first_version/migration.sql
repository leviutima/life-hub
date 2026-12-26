-- CreateEnum
CREATE TYPE "PowerAction" AS ENUM ('WAKE', 'SHUTDOWN', 'RESTART');

-- CreateEnum
CREATE TYPE "PowerCommandStatus" AS ENUM ('PENDING', 'DELIVERED', 'DONE', 'FAILED', 'CANCELED');

-- CreateTable
CREATE TABLE "power_commands" (
    "id" UUID NOT NULL,
    "action" "PowerAction" NOT NULL,
    "status" "PowerCommandStatus" NOT NULL DEFAULT 'PENDING',
    "requested_by" TEXT NOT NULL,
    "requested_at" TIMESTAMPTZ NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "delivered_at" TIMESTAMPTZ,
    "finished_at" TIMESTAMPTZ,

    CONSTRAINT "power_commands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "computer_presence" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "last_seen_at" TIMESTAMPTZ NOT NULL,
    "booted_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "computer_presence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "server_measurements" (
    "minute" TIMESTAMPTZ NOT NULL,
    "measured_at" TIMESTAMPTZ NOT NULL,
    "data" JSONB NOT NULL,

    CONSTRAINT "server_measurements_pkey" PRIMARY KEY ("minute")
);

-- CreateIndex
CREATE INDEX "power_commands_requested_at_idx" ON "power_commands"("requested_at");
