-- CreateTable
CREATE TABLE "CvSettings" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "sectionOrder" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CvSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CvSettings_portfolioId_key" ON "CvSettings"("portfolioId");

-- AddForeignKey
ALTER TABLE "CvSettings" ADD CONSTRAINT "CvSettings_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
