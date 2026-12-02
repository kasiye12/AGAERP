import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text", placeholder: "jdoe" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null;
        }

        const normalizedUsername = credentials.username.trim().toLowerCase();

        const user = await prisma.user.findUnique({
          where: { username: normalizedUsername },
          include: {
            role: {
              include: {
                permissions: {
                  select: { name: true, module: true, action: true },
                },
              },
            },
          },
        });

        if (!user || !user.isActive) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.passwordHash
        );

        if (!isPasswordValid) {
          return null;
        }

        // Track last login timestamp asynchronously
        prisma.user
          .update({
            where: { id: user.id },
            data: { lastLogin: new Date() },
          })
          .catch(() => {});

        const isAdmin =
          user.role.code === "ROLE_SYS_ADMIN" ||
          user.role.name.toLowerCase().includes("administrator");

        const modules = isAdmin
          ? [
              "FINANCE",
              "PROCUREMENT",
              "WAREHOUSE",
              "EQUIPMENT",
              "FLEET",
              "PROJECTS",
              "CONTRACTS",
              "HR",
              "AUDIT",
              "HSE",
              "DOCUMENTS",
              "ICT",
              "SYSTEM",
            ]
          : Array.from(new Set(user.role.permissions.map((p) => p.module)));

        const permissions = user.role.permissions.map((p) => p.name);

        // Return user object for JWT
        return {
          id: user.id,
          username: user.username,
          name: `${user.firstName} ${user.lastName}`,
          role: user.role.name,
          roleCode: user.role.code || "",
          modules,
          permissions,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.role = user.role;
        token.roleCode = user.roleCode;
        token.modules = user.modules || [];
        token.permissions = user.permissions || [];
      } else if (token.id && (!token.modules || token.modules.length === 0)) {
        // Hydrate existing sessions that haven't re-logged in yet
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            include: {
              role: {
                include: {
                  permissions: {
                    select: { name: true, module: true, action: true },
                  },
                },
              },
            },
          });
          if (dbUser?.role) {
            const isAdmin =
              dbUser.role.code === "ROLE_SYS_ADMIN" ||
              dbUser.role.name.toLowerCase().includes("administrator");
            token.role = dbUser.role.name;
            token.roleCode = dbUser.role.code || "";
            token.modules = isAdmin
              ? [
                  "FINANCE",
                  "PROCUREMENT",
                  "WAREHOUSE",
                  "EQUIPMENT",
                  "FLEET",
                  "PROJECTS",
                  "CONTRACTS",
                  "HR",
                  "AUDIT",
                  "HSE",
                  "DOCUMENTS",
                  "ICT",
                  "SYSTEM",
                ]
              : Array.from(new Set(dbUser.role.permissions.map((p) => p.module)));
            token.permissions = dbUser.role.permissions.map((p) => p.name);
          }
        } catch (e) {
          console.error("Error hydrating token permissions:", e);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.username = token.username as string;
        session.user.role = token.role as string;
        session.user.roleCode = token.roleCode as string;
        session.user.modules = (token.modules as string[]) || [];
        session.user.permissions = (token.permissions as string[]) || [];
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET || "fallback-secret-key-aga-erp-2026",
};
