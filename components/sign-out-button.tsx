"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Power } from "lucide-react"

export function SignOutButton() {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)

  async function signOut() {
    setIsPending(true)
    await authClient.signOut()
    router.replace("/login")
    router.refresh()
  }

  return <Button variant="ghost" size="icon-sm" disabled={isPending} onClick={signOut} aria-label="Sign out" title="Sign out">
    <Power />
  </Button>
}
