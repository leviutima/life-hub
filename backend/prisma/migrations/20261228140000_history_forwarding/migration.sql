-- CreateTable
CREATE TABLE "forwarding_cursors" (
    "source" TEXT NOT NULL,
    "position" TEXT NOT NULL,

    CONSTRAINT "forwarding_cursors_pkey" PRIMARY KEY ("source")
);

-- CreateTable
CREATE TABLE "outgoing_events" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL,
    "data" JSONB NOT NULL,

    CONSTRAINT "outgoing_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "outgoing_events_at_idx" ON "outgoing_events"("at");
