import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;

  try {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();

    const { data: order } = await admin
      .from("orders")
      .select("id, store_id")
      .eq("id", orderId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const { data: store } = await admin
      .from("stores")
      .select("id")
      .eq("id", order.store_id)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!store) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { payment_status, shipping_status, courier_name, tracking_id } = body as {
      payment_status?: "pending" | "paid" | "failed" | "refunded";
      shipping_status?: "pending" | "packed" | "shipped" | "delivered";
      courier_name?: string | null;
      tracking_id?: string | null;
    };

    const { data: updated, error } = await admin
      .from("orders")
      .update({
        payment_status,
        shipping_status,
        courier_name: courier_name || null,
        tracking_id: tracking_id || null
      })
      .eq("id", orderId)
      .select("payment_status, shipping_status, courier_name, tracking_id")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ order: updated });
  } catch {
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
