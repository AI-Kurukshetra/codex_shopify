import Link from "next/link";
import { redirect } from "next/navigation";
import { Box, Button, Chip, Container, Paper, Stack, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { createClient } from "@/lib/supabase/server";
import { OrdersManager } from "@/components/dashboard/orders-manager";
import { Order } from "@/lib/types";
import { requireAdminProfile } from "@/lib/auth/roles";

export default async function DashboardOrdersPage() {
  const profile = await requireAdminProfile();
  const supabase = await createClient();

  const { data: store } = await supabase
    .from("stores")
    .select("id")
    .eq("owner_id", profile.userId)
    .maybeSingle();

  if (!store) {
    redirect("/dashboard");
  }

  const { data: orders } = await supabase
    .from("orders")
    .select("id, store_id, customer_email, customer_phone, shipping_address, subtotal, shipping, tax, total, payment_status, shipping_status, courier_name, tracking_id, created_at")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false });

  return (
    <Box
      sx={{
        py: { xs: 3, md: 5 },
        background:
          "radial-gradient(circle at 10% 0%, rgba(11,94,215,0.12), transparent 36%), radial-gradient(circle at 100% 100%, rgba(15,118,110,0.12), transparent 45%)"
      }}
    >
      <Container sx={{ display: "grid", gap: 3 }}>
        <Paper className="reveal-up" sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 4 }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
            <Box>
              <Chip label="Fulfillment" color="primary" variant="outlined" sx={{ mb: 1 }} />
              <Typography variant="h4">Orders Management</Typography>
              <Typography color="text.secondary">Manage payment and shipping lifecycle for all orders.</Typography>
            </Box>
            <Link href="/dashboard" style={{ textDecoration: "none" }}>
              <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />}>Back</Button>
            </Link>
          </Stack>
        </Paper>

        <OrdersManager initialOrders={(orders ?? []) as Order[]} />
      </Container>
    </Box>
  );
}
