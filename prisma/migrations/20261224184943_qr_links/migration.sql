-- CreateTable
CREATE TABLE "QrLink" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "scans" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QrLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "QrLink_portfolioId_key" ON "QrLink"("portfolioId");

-- AddForeignKey
ALTER TABLE "QrLink" ADD CONSTRAINT "QrLink_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
