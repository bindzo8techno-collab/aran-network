"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function LoginForm({ unauthorized = false }: { unauthorized?: boolean }) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState(unauthorized ? "This account does not have dashboard access." : "")
  const [isPending, setIsPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsPending(true)
    try {
      const result = await authClient.signIn.email({ email, password, callbackURL: "/dashboard" })
      if (result.error) {
        setError("Email or password is incorrect.")
        return
      }
      router.push("/dashboard")
      router.refresh()
    } catch {
      setError("Could not sign in. Please try again.")
    } finally {
      setIsPending(false)
    }
  }

  return <form onSubmit={submit} className="grid gap-5">
    <Field>
      <FieldLabel htmlFor="login-email">Email</FieldLabel>
      <Input id="login-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
    </Field>
    <Field>
      <FieldLabel htmlFor="login-password">Password</FieldLabel>
      <Input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
    </Field>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit" disabled={isPending}>{isPending ? "Signing in…" : "Sign in"}</Button>
  </form>
}
