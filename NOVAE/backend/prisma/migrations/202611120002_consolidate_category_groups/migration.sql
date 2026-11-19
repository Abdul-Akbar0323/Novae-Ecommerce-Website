UPDATE "Product" SET "categoryId" = 'lifestyle' WHERE "categoryId" = 'electronics';
UPDATE "Product" SET "categoryId" = 'accessories' WHERE "categoryId" = 'beauty';
UPDATE "Product" SET "categoryId" = 'travel' WHERE "categoryId" = 'fitness';

DELETE FROM "Category" WHERE "id" IN ('electronics', 'beauty', 'fitness');
