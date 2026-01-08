import type { CreateCheckoutSessionInput, CreateCheckoutSessionResponse } from './types';

export async function createCheckoutSession(input: CreateCheckoutSessionInput): Promise<CreateCheckoutSessionResponse> {
  const res = await fetch('/api/payments/create-checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to create checkout session');
  }
  return (await res.json()) as CreateCheckoutSessionResponse;
}
