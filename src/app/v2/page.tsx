import { redirect } from "next/navigation";

// /v2 was promoted to the homepage. Keep the URL working by redirecting.
export default function V2Redirect() {
  redirect("/");
}
