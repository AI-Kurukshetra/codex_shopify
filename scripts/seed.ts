import { config as loadEnv } from "dotenv";
import { createClient } from "@supabase/supabase-js";

loadEnv({ path: ".env.local" });
loadEnv();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEMO_EMAIL = process.env.DEMO_OWNER_EMAIL ?? "demo@storebuilder.local";
const DEMO_PASSWORD = process.env.DEMO_OWNER_PASSWORD ?? "demo123456";
const PRODUCTS_TO_CREATE = 24;
const ORDERS_TO_CREATE = 24;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

type SeedProduct = {
  id: string;
  name: string;
  price: number;
  stock: number;
  image_url: string;
};

type SeedOrderItem = {
  product_id: string;
  product_name: string;
  price: number;
  quantity: number;
  line_total: number;
};

const productCatalog: Array<Omit<SeedProduct, "id">> = [
  { name: "Classic Sneakers", price: 2499, stock: 40, image_url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80" },
  { name: "Minimal Backpack", price: 1999, stock: 28, image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=80" },
  { name: "Ceramic Coffee Mug", price: 399, stock: 80, image_url: "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=1200&q=80" },
  { name: "Linen Office Shirt", price: 1299, stock: 36, image_url: "https://images.unsplash.com/photo-1603251579431-8041402bdeda?auto=format&fit=crop&w=1200&q=80" },
  { name: "Analog Wrist Watch", price: 3299, stock: 24, image_url: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=1200&q=80" },
  { name: "Wireless Earbuds", price: 2799, stock: 42, image_url: "https://images.unsplash.com/photo-1606220838315-056192d5e927?auto=format&fit=crop&w=1200&q=80" },
  { name: "Desk Lamp Pro", price: 1599, stock: 34, image_url: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80" },
  { name: "Yoga Mat Grip", price: 899, stock: 60, image_url: "https://images.unsplash.com/photo-1592432678016-e910b452f9a2?auto=format&fit=crop&w=1200&q=80" },
  { name: "Travel Bottle 1L", price: 499, stock: 90, image_url: "https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=1200&q=80" },
  { name: "Leather Wallet", price: 1499, stock: 30, image_url: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1200&q=80" },
  { name: "Running Shorts", price: 999, stock: 44, image_url: "https://images.unsplash.com/photo-1571945153237-4929e783af4a?auto=format&fit=crop&w=1200&q=80" },
  { name: "Comfy Hoodie", price: 1899, stock: 33, image_url: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=80" },
  { name: "Bluetooth Speaker", price: 2599, stock: 26, image_url: "https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=1200&q=80" },
  { name: "Portable Charger", price: 1399, stock: 52, image_url: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1200&q=80" },
  { name: "Notebook Set", price: 349, stock: 120, image_url: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80" },
  { name: "Mechanical Keyboard", price: 4299, stock: 18, image_url: "https://images.unsplash.com/photo-1517336714739-489689fd1ca8?auto=format&fit=crop&w=1200&q=80" },
  { name: "Ergo Mouse", price: 2199, stock: 22, image_url: "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=1200&q=80" },
  { name: "Noise-Cancel Headphones", price: 6999, stock: 14, image_url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80" },
  { name: "Cotton Bedsheet", price: 1799, stock: 27, image_url: "https://images.unsplash.com/photo-1505693314120-0d443867891c?auto=format&fit=crop&w=1200&q=80" },
  { name: "LED Strip Lights", price: 799, stock: 47, image_url: "https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80" },
  { name: "Smart Thermos", price: 1299, stock: 38, image_url: "https://images.unsplash.com/photo-1542293787938-c9e299b880db?auto=format&fit=crop&w=1200&q=80" },
  { name: "Premium Pen Set", price: 699, stock: 65, image_url: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80" },
  { name: "Sunglasses Polarized", price: 1599, stock: 31, image_url: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=80" },
  { name: "Canvas Tote Bag", price: 549, stock: 70, image_url: "https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=1200&q=80" }
];

const names = ["Aarav", "Diya", "Arjun", "Anaya", "Vivaan", "Ishita", "Kabir", "Meera", "Rohan", "Saanvi"];
const cities = ["Mumbai", "Bengaluru", "Pune", "Hyderabad", "Ahmedabad", "Chennai", "Delhi", "Kolkata"];
const states = ["Maharashtra", "Karnataka", "Maharashtra", "Telangana", "Gujarat", "Tamil Nadu", "Delhi", "West Bengal"];

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDateWithinDays(days: number) {
  const now = Date.now();
  const delta = randomInt(1, days) * 24 * 60 * 60 * 1000;
  return new Date(now - delta).toISOString();
}

async function ensureDemoUser() {
  const { data: usersData, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) throw listError;

  const existing = usersData.users.find((user) => user.email?.toLowerCase() === DEMO_EMAIL.toLowerCase());
  if (existing) return existing;

  const { data, error } = await supabase.auth.admin.createUser({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    email_confirm: true
  });

  if (error || !data.user) throw error || new Error("Failed to create demo user");
  return data.user;
}

async function seed() {
  const user = await ensureDemoUser();

  const { data: existingStore, error: storeLookupError } = await supabase
    .from("stores")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeLookupError) throw storeLookupError;

  let storeId = existingStore?.id;

  if (!storeId) {
    const { data: store, error: storeInsertError } = await supabase
      .from("stores")
      .insert({
        owner_id: user.id,
        name: "Demo INR Store",
        description: "A seeded demo storefront with realistic catalog, orders, and payment states."
      })
      .select("id")
      .single();

    if (storeInsertError || !store) throw storeInsertError || new Error("Failed to create store");
    storeId = store.id;
  }

  const { error: deleteOrdersError } = await supabase.from("orders").delete().eq("store_id", storeId);
  if (deleteOrdersError) throw deleteOrdersError;

  const { error: deleteProductsError } = await supabase.from("products").delete().eq("store_id", storeId);
  if (deleteProductsError) throw deleteProductsError;

  const productsPayload = productCatalog.slice(0, PRODUCTS_TO_CREATE).map((p) => ({
    store_id: storeId,
    name: p.name,
    price: p.price,
    stock: p.stock,
    image_url: p.image_url
  }));

  const { data: insertedProducts, error: insertProductsError } = await supabase
    .from("products")
    .insert(productsPayload)
    .select("id, name, price, stock, image_url");

  if (insertProductsError || !insertedProducts) throw insertProductsError || new Error("Failed to seed products");

  const products: SeedProduct[] = insertedProducts as SeedProduct[];
  const stockByProduct = new Map(products.map((p) => [p.id, p.stock]));
  const orderRows: Array<Record<string, unknown>> = [];
  const orderItemsByIndex: SeedOrderItem[][] = [];

  for (let i = 0; i < ORDERS_TO_CREATE; i += 1) {
    const itemsCount = randomInt(1, 3);
    const selected = [...products].sort(() => Math.random() - 0.5).slice(0, itemsCount);
    const items: SeedOrderItem[] = [];
    let subtotal = 0;

    for (const product of selected) {
      const currentStock = stockByProduct.get(product.id) ?? 0;
      if (currentStock < 1) continue;

      const quantity = randomInt(1, Math.min(3, currentStock));
      const lineTotal = Number((product.price * quantity).toFixed(2));
      items.push({
        product_id: product.id,
        product_name: product.name,
        price: product.price,
        quantity,
        line_total: lineTotal
      });
      subtotal += lineTotal;
      stockByProduct.set(product.id, currentStock - quantity);
    }

    if (items.length === 0) continue;

    const idx = i % names.length;
    const customerName = names[idx];
    const city = cities[idx % cities.length];
    const state = states[idx % states.length];
    const payment_status = i % 7 === 0 ? "failed" : i % 5 === 0 ? "refunded" : i % 2 === 0 ? "paid" : "pending";
    const shipping_status =
      payment_status === "failed"
        ? "pending"
        : i % 4 === 0
          ? "delivered"
          : i % 3 === 0
            ? "shipped"
            : i % 2 === 0
              ? "packed"
              : "pending";

    const shipping = 0;
    const tax = 0;
    const total = Number((subtotal + shipping + tax).toFixed(2));

    orderRows.push({
      store_id: storeId,
      customer_email: `${customerName.toLowerCase()}${i + 1}@example.com`,
      customer_phone: `9${randomInt(100000000, 999999999)}`,
      shipping_address: {
        full_name: `${customerName} Kumar`,
        line1: `${randomInt(10, 999)}, Market Road`,
        line2: "Near Central Plaza",
        city,
        state,
        postal_code: `${randomInt(100000, 999999)}`,
        country: "India"
      },
      subtotal,
      shipping,
      tax,
      total,
      payment_status,
      shipping_status,
      courier_name: shipping_status === "shipped" || shipping_status === "delivered" ? "BlueDart" : null,
      tracking_id:
        shipping_status === "shipped" || shipping_status === "delivered"
          ? `BD${randomInt(10000000, 99999999)}`
          : null,
      created_at: randomDateWithinDays(45)
    });
    orderItemsByIndex.push(items);
  }

  const { data: insertedOrders, error: orderError } = await supabase
    .from("orders")
    .insert(orderRows)
    .select("id");
  if (orderError || !insertedOrders) throw orderError || new Error("Failed to seed orders");

  const orderItemsPayload: Array<Record<string, unknown>> = [];
  insertedOrders.forEach((order, index) => {
    const items = orderItemsByIndex[index] ?? [];
    items.forEach((item) => {
      orderItemsPayload.push({
        order_id: order.id,
        product_id: item.product_id,
        product_name: item.product_name,
        price: item.price,
        quantity: item.quantity,
        line_total: item.line_total
      });
    });
  });

  if (orderItemsPayload.length > 0) {
    const { error: itemError } = await supabase.from("order_items").insert(orderItemsPayload);
    if (itemError) throw itemError;
  }

  for (const [productId, stock] of stockByProduct.entries()) {
    const { error: stockUpdateError } = await supabase
      .from("products")
      .update({ stock })
      .eq("id", productId)
      .eq("store_id", storeId);
    if (stockUpdateError) throw stockUpdateError;
  }

  console.log("Seed complete.");
  console.log(`Products created: ${products.length}`);
  console.log(`Orders created: ${insertedOrders.length}`);
  console.log(`Demo owner email: ${DEMO_EMAIL}`);
  console.log(`Demo owner password: ${DEMO_PASSWORD}`);
  console.log(`Demo store URL: /store/${storeId}`);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
