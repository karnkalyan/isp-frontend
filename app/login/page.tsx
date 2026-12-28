import { LoginShell } from "@/components/auth/login-shell"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Radius Manager - Login Page",
  description: "ISP Management Login",
  generator: "Kalyan Karn",
}

export default function LoginPage() {
  return <LoginShell />
}
