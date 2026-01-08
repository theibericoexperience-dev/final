import type { GetProfileResponse, PatchProfileInput, PatchProfileResponse } from './types';

export async function getUserProfile(signal?: AbortSignal): Promise<GetProfileResponse> {
  const res = await fetch('/api/user/profile', { method: 'GET', signal });
  // Note: server may return 401 for guests; callers decide how to handle.
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to load profile');
  }
  return (await res.json()) as GetProfileResponse;
}

export async function patchUserProfile(input: PatchProfileInput): Promise<PatchProfileResponse> {
  const res = await fetch('/api/user/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to save profile');
  }
  return (await res.json()) as PatchProfileResponse;
}
