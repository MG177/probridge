import { Suspense } from 'react';
import SignInClient from './sign-in-client';

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-surface flex items-center justify-center">
          <div
            className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        </div>
      }
    >
      <SignInClient />
    </Suspense>
  );
}
