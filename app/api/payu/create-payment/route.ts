import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPayuPaymentPayload, getPayuConfig } from "@/lib/payu/server";

function getBaseUrl(request: Request) {
  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envSiteUrl) {
    return envSiteUrl;
  }

  const requestUrl = new URL(request.url);
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (forwardedHost) {
    return `${forwardedProto || requestUrl.protocol.replace(":", "")}://${forwardedHost}`;
  }

  return requestUrl.origin;
}

function normalizeTxnId(orderId: string) {
  const compact = orderId.replace(/-/g, "").slice(0, 20);
  return `TXN${compact}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      order_id,
      store_id,
      customer_name,
      customer_email,
      customer_phone
    }: {
      order_id: string;
      store_id: string;
      customer_name: string;
      customer_email: string;
      customer_phone?: string | null;
    } = body;

    if (!order_id || !store_id || !customer_name || !customer_email) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }
    const supabase = createAdminClient();

    const { data: order } = await supabase
      .from("orders")
      .select("id, store_id, total, payment_status")
      .eq("id", order_id)
      .eq("store_id", store_id)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.payment_status !== "pending") {
      return NextResponse.json({ error: "Order is not pending payment." }, { status: 400 });
    }

    const paymentMode = process.env.PAYMENT_MODE === "payu" ? "payu" : "demo";
    const baseUrl = getBaseUrl(request);
    if (paymentMode === "demo") {
      await supabase
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("id", order.id)
        .eq("store_id", order.store_id);

      return NextResponse.json({
        mode: "demo",
        redirect_url: `${baseUrl}/store/${order.store_id}/success?order=${order.id}`
      });
    }

    const { key, salt, paymentUrl } = getPayuConfig();
    const amount = Number(order.total).toFixed(2);
    const txnid = normalizeTxnId(order.id);

    const payload = createPayuPaymentPayload({
      key,
      salt,
      txnid,
      amount,
      productinfo: `Order ${order.id}`,
      firstname: customer_name.trim().slice(0, 60),
      email: customer_email.trim(),
      phone: (customer_phone || "").trim(),
      surl: `${baseUrl}/api/payu/callback`,
      furl: `${baseUrl}/api/payu/callback`,
      udf1: order.id,
      udf2: order.store_id
    });

    return NextResponse.json({
      action: paymentUrl,
      fields: payload
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
