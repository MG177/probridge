import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import bcrypt from 'bcryptjs';
import clientPromise from '@/lib/mongodb';
import { getProfileByUserId } from '@/lib/profile.repository';

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  adapter: MongoDBAdapter(clientPromise),
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/auth/sign-in',
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      authorize: async (credentials) => {
        if (!credentials?.email || !credentials?.password) return null;
        const email = String(credentials.email).toLowerCase().trim();
        const client = await clientPromise;
        const user = await client
          .db()
          .collection('users')
          .findOne<{
            _id: { toString: () => string };
            email: string;
            name?: string | null;
            password?: string;
          }>({ email });
        if (!user || typeof user.password !== 'string') return null;
        const valid = await bcrypt.compare(
          String(credentials.password),
          user.password,
        );
        if (!valid) return null;
        return {
          id: user._id.toString(),
          email: user.email,
          name: user.name ?? undefined,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user?.id) {
        token.sub = user.id;
        const profile = await getProfileByUserId(user.id);
        token.hasCompletedOnboarding = profile?.hasCompletedOnboarding === true;
      }
      if (
        trigger === 'update' &&
        session &&
        typeof session === 'object' &&
        'hasCompletedOnboarding' in session
      ) {
        token.hasCompletedOnboarding = Boolean(
          (session as { hasCompletedOnboarding?: boolean })
            .hasCompletedOnboarding,
        );
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? '';
        session.user.hasCompletedOnboarding = Boolean(
          token.hasCompletedOnboarding,
        );
      }
      return session;
    },
  },
});
