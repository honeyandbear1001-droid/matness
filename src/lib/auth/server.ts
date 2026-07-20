import { createNeonAuth } from "@neondatabase/auth/next/server";

/** Single Neon Auth server instance — middleware, the /api/auth catch-all
 * route, and every server-side session read all use this same object. */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
  },
});
