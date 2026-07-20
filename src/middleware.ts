// src/middleware.ts
import { auth } from "@/lib/auth/server";

export default auth.middleware({ loginUrl: "/account/login" });

export const config = {
  matcher: ["/account/orders/:path*", "/account/profile/:path*"],
};
