import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      facilityId?: string;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: string;
    facilityId?: string;
    username?: string;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string;
    role: string;
    facilityId?: string;
    username?: string;
  }
}
