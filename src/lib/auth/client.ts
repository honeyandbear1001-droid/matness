"use client";

import { createAuthClient } from "@neondatabase/auth/next";

/** Single browser auth client — every /account/* form calls this instead
 * of constructing its own. Talks to /api/auth/* (Task 5) same-origin. */
export const authClient = createAuthClient();
