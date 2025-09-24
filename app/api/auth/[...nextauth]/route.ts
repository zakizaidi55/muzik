import { prismaClient } from "@/app/lib/db";
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

const handler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET ?? "secret",
  callbacks: {
    // 🔹 Ensure user exists in Prisma
    async signIn({ user }) {
      try {
        await prismaClient.user.upsert({
          where: { email: user.email ?? "" },
          update: { provider: "Google" },
          create: { email: user.email ?? "", provider: "Google" },
        });
      } catch (e) {
        console.log("Error while signin", e);
        return false;
      }
      return true;
    },

    // 🔹 Attach user.id to session
    async session({ session }) {
      if (session.user?.email) {
        const dbUser = await prismaClient.user.findUnique({
          where: { email: session.user.email },
          select: { id: true },
        });
        if (dbUser) {
          session.user.id = dbUser.id; 
        }
      }
      return session;
    },
  },
});

export { handler as GET, handler as POST };
