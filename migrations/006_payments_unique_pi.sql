-- Add unique index on payments.stripe_payment_intent_id to prevent duplicates
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_stripe_pi ON payments (stripe_payment_intent_id);
