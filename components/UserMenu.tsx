"use client";

import React from 'react';
import { useSession, signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function UserMenu() {
  const { data: session } = useSession();
  const router = useRouter();
  const [illuminate, setIlluminate] = React.useState(false);

  const handleClick = React.useCallback(() => {
    if (session?.user) {
      router.push('/panel');
    } else {
      // Warm copy for sign-in: send them to login and bring them back to where they were
      const callbackUrl = window.location.pathname || '/panel';
      signIn(undefined, { callbackUrl });
    }
  }, [router, session]);

  React.useEffect(() => {
    function onIll() {
      setIlluminate(true);
      setTimeout(() => setIlluminate(false), 4000);
    }
    window.addEventListener('illuminateUI', onIll);
    return () => window.removeEventListener('illuminateUI', onIll);
  }, []);

  return (
    <button
      id="landing-open-user-btn"
      type="button"
      aria-label={session?.user ? 'Open your panel' : 'Sign in to your panel'}
      onClick={handleClick}
      className={`group inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[14px] font-semibold uppercase tracking-tight text-white backdrop-blur transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-70 ${illuminate ? 'illuminate illuminate-pulse' : ''}`}
    >
      <span className="text-[15px] font-bold tracking-tight">
        {session?.user
          ? session.user.name
            ? session.user.name.split(' ')[0]
            : 'My panel'
          : 'Sign in'}
      </span>
  <span className="relative flex h-7 w-7 items-center justify-center rounded-full border border-transparent bg-white/10">
        <span className="absolute block h-[2px] w-4 -translate-y-1 rounded-full bg-white transition-transform duration-300 group-hover:translate-x-1" />
        <span className="absolute block h-[2px] w-4 translate-y-1 rounded-full bg-white transition-transform duration-300 group-hover:translate-x-1" />
      </span>
    </button>
  );
}
