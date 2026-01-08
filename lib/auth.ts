import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { createAuthUser, verifyAuthUserPassword } from './db/authUsers';
import { supabaseServer } from './db/supabaseServer';

const {
  GOOGLE_CLIENT_ID = '',
  GOOGLE_CLIENT_SECRET = '',
  NEXTAUTH_SECRET,
} = process.env;

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          scope: 'openid email profile',
          prompt: 'consent',
        },
      },
    }),
    CredentialsProvider({
      id: 'credentials',
      name: 'Email and password',
      credentials: {
        name: { label: 'Name', type: 'text', placeholder: 'Your name' },
        email: { label: 'Email', type: 'email', placeholder: 'you@example.com' },
        password: { label: 'Password', type: 'password' },
        mode: { label: 'Mode', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials) return null;
        const { name, email, password, mode } = credentials as Record<string, string>;
        if (!email || !password) return null;

        if (mode === 'register') {
          const created = await createAuthUser({ name, email, password });
          if (!created) return null;
          return { id: created.id, name: created.name ?? undefined, email: created.email };
        }

        const existing = await verifyAuthUserPassword(email, password);
        if (!existing) return null;
        return { id: existing.id, name: existing.name ?? undefined, email: existing.email };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      try {
  // Log the incoming sign-in objects to diagnose what providers return
  // eslint-disable-next-line no-console
  console.log('[auth.signIn] user:', JSON.stringify(user || {}));
  // eslint-disable-next-line no-console
  console.log('[auth.signIn] account:', JSON.stringify(account || {}));
  // eslint-disable-next-line no-console
  console.log('[auth.signIn] profile:', JSON.stringify(profile || {}));
        // Ensure we have an email and an id for the session user
        const userId = (user as any).id as string | undefined;
        const email = (user as any).email as string | undefined;
        const name = (user as any).name as string | undefined;

        // provider account id (e.g., Google sub) is available on account.providerAccountId
        const providerId = account?.providerAccountId as string | undefined;

        if (!supabaseServer) return true; // cannot persist, but allow sign in
        if (!email) return true;

        const [firstName, ...rest] = (name || '').split(' ');
        const lastName = rest.join(' ') || null;

        // Upsert into user_profiles so panel can load profile automatically.
        // Use email as conflict key so Google sign-ins (which may not provide a NextAuth user.id)
        // still create/update the profile row and attach provider id when available.
        const fullName = name || [firstName, lastName].filter(Boolean).join(' ').trim() || null;
        const upsertPayload: any = {
          name: fullName,
          first_name: firstName || null,
          last_name: lastName,
          email,
          provider: account?.provider ?? null,
          provider_account_id: providerId ?? userId ?? null,
        };

        // Prefer calling a DB-side upsert stored procedure if available for atomic merge
        try {
          const start = Date.now();
          // Try calling RPC first (idempotent) — if RPC not available, fall back to client upsert
          let rpcRes: any = null;
          try {
            rpcRes = await supabaseServer.rpc('upsert_user_profile', { p_payload: upsertPayload });
          } catch (rpcErr) {
            // eslint-disable-next-line no-console
            console.log('[auth.signIn] rpc upsert_user_profile not available or failed, falling back to client upsert', rpcErr.message || rpcErr);
          }
          if (!rpcRes || rpcRes.error) {
            const { data: upsertData, error: upsertError } = await supabaseServer
              .from('user_profiles')
              .upsert(upsertPayload, { onConflict: 'email' })
              .select();
            // eslint-disable-next-line no-console
            console.log('[auth.signIn] fallback upsert returned:', JSON.stringify(upsertData), 'err:', upsertError);
          } else {
            // eslint-disable-next-line no-console
            console.log('[auth.signIn] rpc upsert succeeded:', JSON.stringify(rpcRes));
          }
          const took = Date.now() - start;
          // eslint-disable-next-line no-console
          console.log('[auth.signIn] upsert overall took_ms:', took);
        } catch (err) {
          // eslint-disable-next-line no-console
          console.error('[auth.signIn] upsert attempt failed', err);
        }
      } catch (err) {
        // Log but don't block sign in
        // eslint-disable-next-line no-console
        console.error('[auth.signIn] failed to upsert profile', err);
      }
      return true;
    },
    async jwt({ token, user, account }) {
      // If we have a provider account id (OAuth) prefer that as the stable subject
      if (account?.providerAccountId) {
        token.sub = token.sub ?? account.providerAccountId;
      }
      if (user && (user as any).id) {
        token.sub = (user as any).id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        (session.user as Record<string, unknown>).id = token.sub;
      }
      return session;
    },
  },
  events: {
    async signIn(message) {
      // Run a server-side upsert after sign-in to ensure profiles are persisted.
      try {
        const { user, account, profile } = message as any;
        // eslint-disable-next-line no-console
        console.log('[events.signIn] message user:', JSON.stringify(user || {}));
        // eslint-disable-next-line no-console
        console.log('[events.signIn] message account:', JSON.stringify(account || {}));
        // eslint-disable-next-line no-console
        console.log('[events.signIn] message profile:', JSON.stringify(profile || {}));

        if (!supabaseServer) return;
        const email = (user as any)?.email || (profile as any)?.email;
        if (!email) return;
        const name = (user as any)?.name || (profile as any)?.name || '';
        const [firstName, ...rest] = (name || '').split(' ');
        const lastName = rest.join(' ') || null;
        const providerId = account?.providerAccountId as string | undefined;
        const userId = (user as any)?.id as string | undefined;

        const fullName = name || [firstName, lastName].filter(Boolean).join(' ').trim() || null;
        const upsertPayload: any = {
          name: fullName,
          first_name: firstName || null,
          last_name: lastName,
          email,
          provider: account?.provider ?? null,
          provider_account_id: providerId ?? userId ?? null,
        };

        try {
          // use helper which prefers RPC
          // eslint-disable-next-line no-console
          const res = await (await import('./db/upsertUserProfile')).upsertUserProfile(upsertPayload);
          // eslint-disable-next-line no-console
          console.log('[events.signIn] upsert helper returned', JSON.stringify(res));
        } catch (e) {
          // eslint-disable-next-line no-console
          console.error('[events.signIn] upsert helper failed', e);
        }
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('[events.signIn] failure', err);
      }
    },
  },
  pages: {
    signIn: '/auth/login',
    error: '/auth/error',
  },
  secret: NEXTAUTH_SECRET,
};
