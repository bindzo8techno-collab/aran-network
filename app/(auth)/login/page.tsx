import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { LoginForm } from "@/components/login-form"
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user.role === "admin" && !session.user.banned) redirect("/dashboard")

  const params = await searchParams
  return <main className="flex min-h-screen items-center justify-center bg-muted/30 px-5 py-10">
    <section className="w-full max-w-sm rounded-2xl border bg-background p-7 shadow-sm">
      <p className="text-sm font-medium text-muted-foreground">Aran Network</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Dashboard sign in</h1>
      <p className="mb-6 mt-2 text-sm text-muted-foreground">Use your administrator account to continue.</p>
      <LoginForm unauthorized={params.error === "unauthorized"} />
    </section>
  </main>
}
