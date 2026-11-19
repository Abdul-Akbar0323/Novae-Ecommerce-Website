CREATE TABLE "SiteContent" (
    "id" TEXT NOT NULL DEFAULT 'storefront',
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("id")
);
