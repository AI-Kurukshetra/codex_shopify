import Link from "next/link";
import { Box, Button, Card, CardContent, Chip, Container, Stack, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ShoppingBagRoundedIcon from "@mui/icons-material/ShoppingBagRounded";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/utils";
import { ClearCartOnSuccess } from "@/components/store/clear-cart-on-success";

export default async function SuccessPage({
  params,
  searchParams
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ order?: string }>;
}) {
  const { storeId } = await params;
  const { order } = await searchParams;

  if (!order) {
    return (
      <Box sx={{ py: 6 }}>
        <Container maxWidth="sm">
          <Card sx={{ borderRadius: 4 }}>
            <CardContent>
              <Typography color="error">Missing order id.</Typography>
            </CardContent>
          </Card>
        </Container>
      </Box>
    );
  }

  const supabase = createAdminClient();
  const { data: existingOrderData } = await supabase
    .from("orders")
    .select("id, total, customer_email, payment_status, shipping_status")
    .eq("id", order)
    .eq("store_id", storeId)
    .maybeSingle();

  if (!existingOrderData) {
    return (
      <Box sx={{ py: 6 }}>
        <Container maxWidth="sm">
          <Card sx={{ borderRadius: 4 }}>
            <CardContent>
              <Typography color="error">Order not found.</Typography>
            </CardContent>
          </Card>
        </Container>
      </Box>
    );
  }

  const orderData = existingOrderData;

  return (
    <Box
      sx={{
        py: 6,
        background:
          "radial-gradient(circle at 10% 0%, rgba(11,94,215,0.12), transparent 36%), radial-gradient(circle at 100% 100%, rgba(15,118,110,0.12), transparent 45%)"
      }}
    >
      <Container maxWidth="sm">
        {orderData.payment_status === "paid" ? <ClearCartOnSuccess storeId={storeId} /> : null}
        <Card className="reveal-up" sx={{ borderRadius: 4 }}>
          <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
            <Chip
              label={orderData.payment_status === "paid" ? "Payment Successful" : "Order Created"}
              color={orderData.payment_status === "paid" ? "success" : "warning"}
              variant="outlined"
              icon={orderData.payment_status === "paid" ? <CheckCircleRoundedIcon /> : undefined}
            />
            <Typography variant="h5" sx={{ mt: 1.2 }}>Order confirmed</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.8 }}>
              Your purchase has been recorded and is now in the fulfillment pipeline.
            </Typography>
            <Stack spacing={0.7} sx={{ mt: 2 }}>
              <Typography>Order ID: {orderData.id}</Typography>
              <Typography>Total: {formatINR(Number(orderData.total))}</Typography>
              <Typography>Email: {orderData.customer_email}</Typography>
              <Typography>Payment Status: {orderData.payment_status}</Typography>
              <Typography>Shipping Status: {orderData.shipping_status}</Typography>
            </Stack>

            <Box sx={{ display: "flex", gap: 1, mt: 3, flexWrap: "wrap" }}>
              <Link href={`/store/${storeId}`} style={{ textDecoration: "none" }}>
                <Button variant="contained" startIcon={<ShoppingBagRoundedIcon />}>Continue Shopping</Button>
              </Link>
              <Link href={`/store/${storeId}/checkout`} style={{ textDecoration: "none" }}>
                <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />}>Back to Checkout</Button>
              </Link>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
