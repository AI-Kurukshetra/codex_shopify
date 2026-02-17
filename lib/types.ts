export type Store = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  slug?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  created_at: string;
};

export type Product = {
  id: string;
  store_id: string;
  name: string;
  slug?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  price: number;
  image_url: string | null;
  stock: number;
  created_at: string;
};

export type ShippingAddress = {
  full_name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
};

export type Order = {
  id: string;
  store_id: string;
  user_id?: string | null;
  customer_email: string;
  customer_phone: string | null;
  shipping_address: ShippingAddress;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  payment_status: "pending" | "paid" | "failed" | "refunded";
  shipping_status: "pending" | "packed" | "shipped" | "delivered";
  courier_name: string | null;
  tracking_id: string | null;
  created_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  price: number;
  quantity: number;
  line_total: number;
};

export type CartItem = {
  product_id: string;
  name: string;
  price: number;
  image_url: string | null;
  quantity: number;
  stock: number;
  store_id: string;
};
