import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("role, is_blocked")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.is_blocked) {
    return { error: NextResponse.json({ error: "Account blocked" }, { status: 403 }) };
  }
  if (profile?.role !== "admin") {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { admin, requesterId: user.id };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  const gate = await assertAdmin();
  if ("error" in gate) return gate.error;

  const body = await request.json();
  const isBlocked = Boolean(body?.is_blocked);

  if (gate.requesterId === userId) {
    return NextResponse.json({ error: "Admin cannot block self." }, { status: 400 });
  }

  const { error } = await gate.admin
    .from("profiles")
    .update({ is_blocked: isBlocked })
    .eq("id", userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  const gate = await assertAdmin();
  if ("error" in gate) return gate.error;

  if (gate.requesterId === userId) {
    return NextResponse.json({ error: "Admin cannot delete self." }, { status: 400 });
  }

  const { data: targetProfile } = await gate.admin
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (targetProfile?.role === "admin") {
    return NextResponse.json({ error: "Deleting another admin is not allowed." }, { status: 400 });
  }

  const { error } = await gate.admin.auth.admin.deleteUser(userId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
