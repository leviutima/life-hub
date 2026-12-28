-- CreateTable
CREATE TABLE "assistant_requests" (
    "id" TEXT NOT NULL,
    "skill" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "result" JSONB,
    "changes" JSONB,
    "undone_at" TIMESTAMPTZ(3),

    CONSTRAINT "assistant_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "assistant_requests_created_at_idx" ON "assistant_requests"("created_at");
