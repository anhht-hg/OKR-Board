-- CreateTable
CREATE TABLE "OkrItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "code" TEXT,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "year" INTEGER NOT NULL DEFAULT 2026,
    "project" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Chưa bắt đầu',
    "startDate" DATETIME,
    "endDate" DATETIME,
    "owner" TEXT,
    "stakeholder" TEXT,
    "chotFlag" TEXT,
    "isOptional" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" DATETIME,
    "strategicPillar" TEXT,
    "deadline" TEXT,
    "pic" TEXT,
    "scope" TEXT,
    "description" TEXT,
    "successMetric" TEXT,
    "targetValue" TEXT,
    "measureFormula" TEXT,
    "corporateKRLinkage" TEXT,
    "notes" TEXT,
    "progressPct" REAL NOT NULL DEFAULT 0,
    "parentId" TEXT,
    CONSTRAINT "OkrItem_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "OkrItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OkrYear" (
    "year" INTEGER NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'admin'
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "changedBy" TEXT,
    "itemId" TEXT NOT NULL,
    "itemTitle" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "itemCode" TEXT,
    "action" TEXT NOT NULL,
    "field" TEXT,
    "oldValue" TEXT,
    "newValue" TEXT
);

-- CreateTable
CREATE TABLE "ActionPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "notes" TEXT,
    "closedAt" DATETIME
);

-- CreateTable
CREATE TABLE "MonthlyGoal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "planId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT NOT NULL,
    "okrLinkage" TEXT,
    "expectedResult" TEXT,
    CONSTRAINT "MonthlyGoal_planId_fkey" FOREIGN KEY ("planId") REFERENCES "ActionPlan" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ActionItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "goalId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "task" TEXT NOT NULL,
    "expectedResult" TEXT,
    "pic" TEXT,
    "startDate" DATETIME,
    "endDate" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'Chưa triển khai',
    "budget" TEXT,
    "okrLinkage" TEXT,
    "carriedOver" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "ActionItem_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "MonthlyGoal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "KpiItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "planId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "metric" TEXT NOT NULL,
    "target" TEXT,
    "actual" TEXT,
    "note" TEXT,
    CONSTRAINT "KpiItem_planId_fkey" FOREIGN KEY ("planId") REFERENCES "ActionPlan" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "OkrItem_year_idx" ON "OkrItem"("year");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "MonthlyGoal_planId_idx" ON "MonthlyGoal"("planId");

-- CreateIndex
CREATE INDEX "ActionItem_goalId_idx" ON "ActionItem"("goalId");

-- CreateIndex
CREATE INDEX "KpiItem_planId_idx" ON "KpiItem"("planId");

