-- Every existing item belongs to 2026.
ALTER TABLE "OkrItem" ADD COLUMN "year" INTEGER NOT NULL DEFAULT 2026;

CREATE INDEX "OkrItem_year_idx" ON "OkrItem"("year");

CREATE TABLE "OkrYear" (
    "year" INTEGER NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "OkrYear" ("year") VALUES (2026);
