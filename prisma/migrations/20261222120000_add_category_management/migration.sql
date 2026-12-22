-- Add archive configuration fields to categories.
ALTER TABLE "Category" ADD COLUMN "description" TEXT;
ALTER TABLE "Category" ADD COLUMN "metaTitle" TEXT;
ALTER TABLE "Category" ADD COLUMN "metaDescription" TEXT;
ALTER TABLE "Category" ADD COLUMN "robots" TEXT NOT NULL DEFAULT 'index, follow';
ALTER TABLE "Category" ADD COLUMN "visibility" TEXT NOT NULL DEFAULT 'PUBLIC';
ALTER TABLE "Category" ADD COLUMN "layout" TEXT NOT NULL DEFAULT 'GRID_3';
ALTER TABLE "Category" ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Category" ADD COLUMN "parentId" INTEGER REFERENCES "Category" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Category_parentId_idx" ON "Category"("parentId");
