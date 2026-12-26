-- CreateTable
CREATE TABLE "records" (
    "owner" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "data" JSONB,
    "edited_at" TIMESTAMPTZ(3) NOT NULL,
    "version" INTEGER NOT NULL,

    CONSTRAINT "records_pkey" PRIMARY KEY ("owner","kind","id")
);

-- CreateIndex
CREATE UNIQUE INDEX "records_owner_version_key" ON "records"("owner", "version");
