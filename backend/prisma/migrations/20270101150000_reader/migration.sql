-- CreateTable
CREATE TABLE "reader_access" (
    "owner" TEXT NOT NULL,
    "secret_hash" TEXT NOT NULL,
    "connected_at" TIMESTAMPTZ(3) NOT NULL,
    "seen_at" TIMESTAMPTZ(3),

    CONSTRAINT "reader_access_pkey" PRIMARY KEY ("owner")
);

-- CreateTable
CREATE TABLE "reader_positions" (
    "owner" TEXT NOT NULL,
    "document" TEXT NOT NULL,
    "book_id" TEXT,
    "progress" TEXT NOT NULL,
    "percentage" DOUBLE PRECISION NOT NULL,
    "device" TEXT NOT NULL,
    "device_id" TEXT NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "reader_positions_pkey" PRIMARY KEY ("owner","document")
);

-- CreateIndex
CREATE UNIQUE INDEX "reader_access_secret_hash_key" ON "reader_access"("secret_hash");
