-- Store the company's declared business activity as identity metadata only.
-- This does not alter dashboard columns, item definitions, balances, or accounting behavior.
ALTER TABLE daga_shop_registration_challenges ADD COLUMN business_activity TEXT NOT NULL DEFAULT '';
ALTER TABLE daga_stores ADD COLUMN business_activity TEXT NOT NULL DEFAULT '';
