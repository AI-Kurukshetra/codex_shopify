import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { Product, Store } from "@/lib/types";
import { Storefront } from "@/components/store/storefront";

export async function generateMetadata({ params }: { params: Promise<{ storeId: string }> }): Promise<Metadata> {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: store } = await supabase
    .from("stores")
    .select("*")
    .eq("id", storeId)
    .maybeSingle();

  if (!store) {
    return {
      title: "Store Not Found"
    };
  }

  const typedStore = store as Store;
  const title = typedStore.meta_title || `${typedStore.name} | Store Builder Pro`;
  const description =
    typedStore.meta_description ||
    typedStore.description ||
    `Shop products from ${typedStore.name}.`;

  return {
    title,
    description
  };
}

export default async function StorePage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: store } = await supabase
    .from("stores")
    .select("*")
    .eq("id", storeId)
    .maybeSingle();

  if (!store) {
    notFound();
  }

  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  const { data: soldOrderItems } = await admin
    .from("order_items")
    .select("product_id, quantity, orders!inner(store_id)")
    .eq("orders.store_id", storeId);

  const soldByProduct = new Map<string, number>();
  (soldOrderItems ?? []).forEach((row) => {
    const productId = row.product_id as string | null;
    if (!productId) return;
    soldByProduct.set(productId, (soldByProduct.get(productId) ?? 0) + Number(row.quantity ?? 0));
  });

  const bestSellerIds = [...soldByProduct.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([productId]) => productId);

  return <Storefront store={store as Store} products={(products ?? []) as Product[]} bestSellerIds={bestSellerIds} />;
}
