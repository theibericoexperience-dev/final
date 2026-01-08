-- 004_upsert_user_profile_proc.sql
-- Upsert stored procedure for user_profiles
-- This function expects a JSON payload with optional fields:
-- { email, name, preferred_name, first_name, last_name, avatar_url, phone, provider, provider_account_id, metadata }

CREATE OR REPLACE FUNCTION public.upsert_user_profile(p_payload jsonb)
RETURNS public.user_profiles AS $$
DECLARE
  v_email text;
  v_provider text;
  v_provider_account_id text;
  v_result public.user_profiles;
BEGIN
  v_email := LOWER((p_payload ->> 'email')::text);
  v_provider := p_payload ->> 'provider';
  v_provider_account_id := p_payload ->> 'provider_account_id';

  -- Attempt to match by provider+provider_account_id first if provided
  IF v_provider IS NOT NULL AND v_provider_account_id IS NOT NULL THEN
    SELECT * INTO v_result FROM public.user_profiles
    WHERE provider = v_provider AND provider_account_id = v_provider_account_id
    LIMIT 1;
  END IF;

  -- If not found, match by email
  IF v_result IS NULL AND v_email IS NOT NULL THEN
    SELECT * INTO v_result FROM public.user_profiles
    WHERE lower(email) = v_email
    LIMIT 1;
  END IF;

  IF v_result IS NULL THEN
    -- Insert new profile
    INSERT INTO public.user_profiles (email, name, preferred_name, first_name, last_name, avatar_url, phone, provider, provider_account_id, metadata, created_at, updated_at)
    VALUES (
      p_payload ->> 'email',
      p_payload ->> 'name',
      p_payload ->> 'preferred_name',
      p_payload ->> 'first_name',
      p_payload ->> 'last_name',
      p_payload ->> 'avatar_url',
      p_payload ->> 'phone',
      v_provider,
      v_provider_account_id,
      COALESCE(p_payload -> 'metadata', '{}'::jsonb),
      now(), now()
    ) RETURNING * INTO v_result;
  ELSE
    -- Update existing profile - only overwrite if incoming non-null for key fields
    UPDATE public.user_profiles
    SET
      name = COALESCE(NULLIF(p_payload ->> 'name',''), user_profiles.name),
      preferred_name = COALESCE(NULLIF(p_payload ->> 'preferred_name',''), user_profiles.preferred_name),
      first_name = COALESCE(NULLIF(p_payload ->> 'first_name',''), user_profiles.first_name),
      last_name = COALESCE(NULLIF(p_payload ->> 'last_name',''), user_profiles.last_name),
      avatar_url = COALESCE(NULLIF(p_payload ->> 'avatar_url',''), user_profiles.avatar_url),
      phone = COALESCE(NULLIF(p_payload ->> 'phone',''), user_profiles.phone),
      provider = COALESCE(NULLIF(v_provider,''), user_profiles.provider),
      provider_account_id = COALESCE(NULLIF(v_provider_account_id,''), user_profiles.provider_account_id),
      metadata = COALESCE(user_profiles.metadata, '{}'::jsonb) || COALESCE(p_payload -> 'metadata', '{}'::jsonb),
      updated_at = now()
    WHERE id = v_result.id
    RETURNING * INTO v_result;
  END IF;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
