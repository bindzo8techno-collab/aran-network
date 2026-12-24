import { auth } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const bootstrapToken = process.env.ADMIN_BOOTSTRAP_TOKEN;
  if (!bootstrapToken || request.headers.get("authorization") !== `Bearer ${bootstrapToken}`) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  let body: { email?: unknown; name?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { email, name, password } = body;
  if (
    typeof email !== "string" ||
    typeof name !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !name.trim() ||
    password.length < 12
  ) {
    return Response.json(
      { error: "Provide a valid email, name, and a password of at least 12 characters" },
      { status: 400 },
    );
  }

  try {
    const user = await auth.api.createUser({
      body: {
        email: email.trim(),
        name: name.trim(),
        password,
        role: "admin",
      },
    });

    return Response.json({
      id: user.user.id,
      email: user.user.email,
      role: user.user.role,
    });
  } catch (error) {
    console.error("Admin bootstrap failed", error);
    return Response.json({ error: "Could not create admin account" }, { status: 409 });
  }
}
