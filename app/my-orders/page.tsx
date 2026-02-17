import Link from "next/link";
import { redirect } from "next/navigation";
import { Box, Button, Card, CardContent, Chip, Container, Stack, Typography } from "@mui/material";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth/roles";
import { formatINR } from "@/lib/utils";
import { Order } from "@/lib/types";

export default async function MyOrdersPage() {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/auth/login");
  }

  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("id, store_id, total, payment_status, shipping_status, created_at")
    .eq("user_id", profile.userId)
    .order("created_at", { ascending: false });

  const rows = (orders ?? []) as Array<Pick<Order, "id" | "store_id" | "total" | "payment_status" | "shipping_status" | "created_at">>;

  return (
    <Box
      sx={{
        py: { xs: 3, md: 5 },
        background:
          "radial-gradient(circle at 10% 0%, rgba(11,94,215,0.12), transparent 36%), radial-gradient(circle at 100% 100%, rgba(15,118,110,0.12), transparent 45%)"
      }}
    >
      <Container sx={{ display: "grid", gap: 2.5 }}>
        <Typography variant="h4">My Orders</Typography>
        <Typography color="text.secondary">Track your purchases and shipping progress.</Typography>

        {rows.length === 0 ? (
          <Card sx={{ borderRadius: 4 }}>
            <CardContent>
              <Typography color="text.secondary">No orders yet.</Typography>
            </CardContent>
          </Card>
        ) : null}

        {rows.map((order) => (
          <Card key={order.id} sx={{ borderRadius: 4 }}>
            <CardContent>
              <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1.5}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={800}>Order {order.id}</Typography>
                  <Typography variant="body2" color="text.secondary">{new Date(order.created_at).toLocaleString()}</Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <Chip size="small" label={order.payment_status} color={order.payment_status === "paid" ? "success" : "default"} />
                  <Chip size="small" label={order.shipping_status} color={order.shipping_status === "delivered" ? "success" : "default"} />
                  <Typography fontWeight={800}>{formatINR(Number(order.total))}</Typography>
                </Stack>
              </Stack>

              <Stack direction="row" sx={{ mt: 1.5 }}>
                <Link href={`/store/${order.store_id}`} style={{ textDecoration: "none" }}>
                  <Button variant="outlined" startIcon={<StorefrontRoundedIcon />}>
                    View Store
                  </Button>
                </Link>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Container>
    </Box>
  );
}
