import NextAuth from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;   // Prisma UUID
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }

  interface User {
    id: string;   // Prisma User.id
    email: string;
    name?: string | null;
    image?: string | null;
  }
}
