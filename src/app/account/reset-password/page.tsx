import Image from "next/image";
import { BG, TEXT } from "@/components/v2/theme";
import ResetPasswordForm from "./ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16"
      style={{ background: BG, color: TEXT }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8 text-2xl">Choose a new password</h1>
      <ResetPasswordForm />
    </main>
  );
}
