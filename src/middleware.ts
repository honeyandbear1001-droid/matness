// src/middleware.ts
import { auth } from "@/lib/auth/server";

export default auth.middleware({ loginUrl: "/account/login" });

export const config = {
  matcher: [
    "/account/orders/:path*",
    "/account/profile/:path*",
    // Partner surfaces. The pages re-check the dealer record themselves; this
    // just keeps signed-out traffic off them entirely.
    "/partners/dashboard/:path*",
    "/partners/build/:path*",
  ],
};
