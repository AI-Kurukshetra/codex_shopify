import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { applyCoupon } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      store_id,
      items,
      customer_email,
      customer_phone,
      shipping_address,
      payment_status,
      coupon_code
    }: {
      store_id: string;
      items: Array<{ product_id: string; quantity: number }>;
      customer_email: string;
      customer_phone?: string | null;
      payment_status?: "pending" | "paid" | "failed";
      coupon_code?: string;
      shipping_address: {
        full_name: string;
        line1: string;
        line2?: string;
        city: string;
        state: string;
        postal_code: string;
        country: string;
      };
    } = body;

    if (!store_id || !Array.isArray(items) || items.length === 0 || !customer_email || !shipping_address) {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    const normalizedPaymentStatus = payment_status && ["pending", "paid", "failed"].includes(payment_status)
      ? payment_status
      : "pending";

    const supabase = createAdminClient();

    const productIds = items.map((item) => item.product_id);
    const { data: products, error: productError } = await supabase
      .from("products")
      .select("id, name, price, stock, store_id")
      .eq("store_id", store_id)
      .in("id", productIds);

    if (productError) {
      return NextResponse.json({ error: productError.message }, { status: 400 });
    }

    const productMap = new Map((products ?? []).map((p) => [p.id, p]));

    const normalizedItems = [] as Array<{
      product_id: string;
      product_name: string;
      price: number;
      quantity: number;
      line_total: number;
      next_stock: number;
    }>;

    for (const item of items) {
      const found = productMap.get(item.product_id);
      if (!found) {
        return NextResponse.json({ error: "Product not found." }, { status: 400 });
      }

      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        return NextResponse.json({ error: "Invalid quantity." }, { status: 400 });
      }

      if (item.quantity > found.stock) {
        return NextResponse.json({ error: `Insufficient stock for ${found.name}.` }, { status: 400 });
      }

      const unitPrice = Number(found.price);
      normalizedItems.push({
        product_id: found.id,
        product_name: found.name,
        price: unitPrice,
        quantity: item.quantity,
        line_total: Number((unitPrice * item.quantity).toFixed(2)),
        next_stock: found.stock - item.quantity
      });
    }

    const subtotal = Number(normalizedItems.reduce((sum, item) => sum + item.line_total, 0).toFixed(2));
    const couponResult = applyCoupon(subtotal, coupon_code);
    if (coupon_code && !couponResult.isValid) {
      return NextResponse.json({ error: couponResult.message || "Invalid coupon code." }, { status: 400 });
    }
    const discount = couponResult.discount;
    const shipping = 0;
    const tax = 0;
    const total = Number((subtotal - discount).toFixed(2));

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        store_id,
        user_id: null,
        customer_email,
        customer_phone: customer_phone || null,
        shipping_address,
        subtotal,
        shipping,
        tax,
        total,
        payment_status: normalizedPaymentStatus,
        shipping_status: "pending"
      })
      .select("id")
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: orderError?.message || "Failed to create order." }, { status: 400 });
    }

    const orderItemsPayload = normalizedItems.map((item) => ({
      order_id: order.id,
      product_id: item.product_id,
      product_name: item.product_name,
      price: item.price,
      quantity: item.quantity,
      line_total: item.line_total
    }));

    const { error: itemError } = await supabase.from("order_items").insert(orderItemsPayload);
    if (itemError) {
      await supabase.from("orders").delete().eq("id", order.id);
      return NextResponse.json({ error: itemError.message }, { status: 400 });
    }

    for (const item of normalizedItems) {
      const { error: stockError } = await supabase
        .from("products")
        .update({ stock: item.next_stock })
        .eq("id", item.product_id)
        .eq("store_id", store_id);

      if (stockError) {
        return NextResponse.json({ error: stockError.message }, { status: 400 });
      }
    }

    return NextResponse.json({ order_id: order.id }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Unexpected error." }, { status: 500 });
  }
}
