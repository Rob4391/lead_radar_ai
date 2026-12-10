CREATE TABLE "LeadSearchMatch" (
    "leadId" INTEGER NOT NULL,
    "city" TEXT NOT NULL,
    "category" TEXT NOT NULL,

    CONSTRAINT "LeadSearchMatch_pkey" PRIMARY KEY ("city", "category", "leadId"),
    CONSTRAINT "LeadSearchMatch_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "LeadSearchMatch_leadId_idx" ON "LeadSearchMatch"("leadId");
