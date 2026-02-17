import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Box, Button, Container, Divider, Paper, Stack, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "@/components/dashboard/print-button";
import { requireAdminProfile } from "@/lib/auth/roles";

type OrderItemRow = {
  id: string;
  product_name: string;
  quantity: number;
};

export default async function PackingSlipPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const profile = await requireAdminProfile();
  const supabase = await createClient();

  const { data: store } = await supabase
    .from("stores")
    .select("id, name")
    .eq("owner_id", profile.userId)
    .maybeSingle();

  if (!store) {
    redirect("/dashboard");
  }

  const { data: order } = await supabase
    .from("orders")
    .select("id, created_at, customer_email, customer_phone, shipping_address, shipping_status, courier_name, tracking_id")
    .eq("id", orderId)
    .eq("store_id", store.id)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const { data: orderItems } = await supabase
    .from("order_items")
    .select("id, product_name, quantity")
    .eq("order_id", order.id);

  const items = (orderItems ?? []) as OrderItemRow[];
  const shippingAddress = order.shipping_address as Record<string, string | undefined>;

  return (
    <Box sx={{ py: 4, background: "background.default", minHeight: "100vh" }}>
      <Container maxWidth="md" sx={{ display: "grid", gap: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
          <Link href="/dashboard/orders" style={{ textDecoration: "none" }}>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />}>
              Back to Orders
            </Button>
          </Link>
          <PrintButton />
        </Stack>

        <Paper sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 3 }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <LocalShippingRoundedIcon color="primary" />
                <Typography variant="h5">Packing Slip</Typography>
              </Stack>
              <Typography color="text.secondary">{store.name}</Typography>
            </Box>
            <Box>
              <Typography variant="body2"><b>Order:</b> {order.id}</Typography>
              <Typography variant="body2"><b>Date:</b> {new Date(order.created_at).toLocaleString()}</Typography>
              <Typography variant="body2"><b>Shipping Status:</b> {order.shipping_status}</Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={3}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle2">Ship To</Typography>
              <Typography variant="body2">{shippingAddress.full_name || "Customer"}</Typography>
              <Typography variant="body2">{shippingAddress.line1 || "-"}</Typography>
              {shippingAddress.line2 ? <Typography variant="body2">{shippingAddress.line2}</Typography> : null}
              <Typography variant="body2">
                {[shippingAddress.city, shippingAddress.state, shippingAddress.postal_code].filter(Boolean).join(", ")}
              </Typography>
              <Typography variant="body2">{shippingAddress.country || "-"}</Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>{order.customer_email}</Typography>
              <Typography variant="body2">{order.customer_phone || "-"}</Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle2">Shipment Info</Typography>
              <Typography variant="body2"><b>Courier:</b> {order.courier_name || "-"}</Typography>
              <Typography variant="body2"><b>Tracking ID:</b> {order.tracking_id || "-"}</Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Stack spacing={1}>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="subtitle2">Item</Typography>
              <Typography variant="subtitle2">Qty</Typography>
            </Stack>
            {items.map((item) => (
              <Stack key={item.id} direction="row" justifyContent="space-between">
                <Typography variant="body2">{item.product_name}</Typography>
                <Typography variant="body2">{item.quantity}</Typography>
              </Stack>
            ))}
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
