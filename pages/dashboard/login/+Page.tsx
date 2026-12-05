import { useState } from "react"

import { api } from "@/lib/api"
import { messageForError } from "@/lib/messages"

import { SignInPage } from "@/pages/dashboard/components/SignIn"

/* Dedicated login route at /dashboard/login. Unauthenticated visitors are
   redirected here from /dashboard. After a successful sign-in the visitor is
   sent back to the workspace. */
export default function LoginPage() {
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const handleLogin = async (email: string, password: string, cfTurnstileResponse?: string) => {
    setBusy(true)
    setError("")
    try {
      await api.login(email, password, cfTurnstileResponse)
      window.location.replace("/dashboard")
    } catch (ex) {
      setBusy(false)
      const { message } = messageForError(ex)
      setError(message)
    }
  }

  return (
    <SignInPage onLogin={handleLogin} busy={busy} error={error || undefined} />
  )
}
