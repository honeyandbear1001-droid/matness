import { redirect } from "next/navigation";

// The configurator now lives on the homepage (#configurator). /build was an
// earlier standalone copy — redirect so there's a single configurator.
export default function BuildRedirect() {
  redirect("/#configurator");
}
