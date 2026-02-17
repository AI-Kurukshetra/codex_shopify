import Link from "next/link";
import { Box, Button, Chip, CircularProgress, Container, Paper, Stack, Typography } from "@mui/material";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import CurrencyRupeeRoundedIcon from "@mui/icons-material/CurrencyRupeeRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import TodayRoundedIcon from "@mui/icons-material/TodayRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { StoreSettings } from "@/components/dashboard/store-settings";
import { Store } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import { requireAdminProfile } from "@/lib/auth/roles";

export default async function DashboardPage() {
  const profile = await requireAdminProfile();
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data } = await supabase
    .from("stores")
    .select("*")
    .eq("owner_id", profile.userId)
    .maybeSingle();

  const store = (data as Store | null) ?? null;
  const navActionSx = { width: 154, minWidth: 154, height: 44 };

  let totalSales = 0;
  let totalOrders = 0;
  let paidRate = 0;
  let todayOrders = 0;
  let topProductName = "N/A";
  let productsCount = 0;
  let lowStockProducts = 0;

  if (store) {
    const [{ data: orders }, { data: products }] = await Promise.all([
      supabase
        .from("orders")
        .select("total, payment_status, created_at")
        .eq("store_id", store.id),
      supabase
        .from("products")
        .select("id, stock")
        .eq("store_id", store.id)
    ]);

    const orderRows = orders ?? [];
    const productRows = products ?? [];
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    totalOrders = orderRows.length;
    const paidOrders = orderRows.filter((order) => order.payment_status === "paid");
    totalSales = paidOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    paidRate = totalOrders > 0 ? Math.round((paidOrders.length / totalOrders) * 100) : 0;
    todayOrders = orderRows.filter((order) => new Date(order.created_at).getTime() >= startOfToday.getTime()).length;

    productsCount = productRows.length;
    lowStockProducts = productRows.filter((product) => Number(product.stock) > 0 && Number(product.stock) <= 5).length;

    const { data: orderItems } = await admin
      .from("order_items")
      .select("product_name, quantity, orders!inner(store_id)")
      .eq("orders.store_id", store.id);

    const soldMap = new Map<string, number>();
    (orderItems ?? []).forEach((row) => {
      const name = String(row.product_name ?? "");
      if (!name) return;
      soldMap.set(name, (soldMap.get(name) ?? 0) + Number(row.quantity ?? 0));
    });
    const top = [...soldMap.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top) {
      topProductName = top[0];
    }
  }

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
              <Chip label="Operations Console" color="primary" variant="outlined" sx={{ mb: 1 }} />
              <Typography variant="h4">Dashboard</Typography>
              <Typography color="text.secondary">Monitor catalog, orders, and storefront performance from one view.</Typography>
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {store ? (
                <>
                  <Link href="/dashboard/products" style={{ textDecoration: "none" }}>
                    <Button variant="outlined" startIcon={<Inventory2RoundedIcon />} sx={navActionSx}>Products</Button>
                  </Link>
                  <Link href="/dashboard/orders" style={{ textDecoration: "none" }}>
                    <Button variant="outlined" startIcon={<LocalShippingRoundedIcon />} sx={navActionSx}>Orders</Button>
                  </Link>
                </>
              ) : null}
            </Stack>
          </Stack>
        </Paper>

        {store ? (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", xl: "repeat(3, 1fr)" }, gap: 2 }}>
            <Paper sx={{ p: 2.5, borderRadius: 4 }}>
              <Stack spacing={1.2}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">Total Sales</Typography>
                  <CurrencyRupeeRoundedIcon color="primary" />
                </Stack>
                <Typography variant="h5">{formatINR(totalSales)}</Typography>
                <Typography variant="caption" color="text.secondary">Revenue from paid orders</Typography>
              </Stack>
            </Paper>

            <Paper sx={{ p: 2.5, borderRadius: 4 }}>
              <Stack spacing={1.2}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">Total Orders</Typography>
                  <ReceiptLongRoundedIcon color="primary" />
                </Stack>
                <Typography variant="h5">{totalOrders}</Typography>
                <Typography variant="caption" color="text.secondary">All-time order volume</Typography>
              </Stack>
            </Paper>

            <Paper sx={{ p: 2.5, borderRadius: 4 }}>
              <Stack spacing={1.2}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">Payment Success</Typography>
                  <CheckCircleRoundedIcon color="primary" />
                </Stack>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <CircularProgress variant="determinate" value={paidRate} size={42} thickness={5.4} />
                  <Typography variant="h5">{paidRate}%</Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary">Paid orders ratio</Typography>
              </Stack>
            </Paper>

            <Paper sx={{ p: 2.5, borderRadius: 4 }}>
              <Stack spacing={1.2}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">Products</Typography>
                  <Inventory2RoundedIcon color="primary" />
                </Stack>
                <Typography variant="h5">{productsCount}</Typography>
                <Typography variant="caption" color={lowStockProducts > 0 ? "warning.main" : "text.secondary"}>
                  {lowStockProducts > 0 ? `${lowStockProducts} low-stock item(s)` : "Inventory healthy"}
                </Typography>
              </Stack>
            </Paper>

            <Paper sx={{ p: 2.5, borderRadius: 4 }}>
              <Stack spacing={1.2}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">Orders Today</Typography>
                  <TodayRoundedIcon color="primary" />
                </Stack>
                <Typography variant="h5">{todayOrders}</Typography>
                <Typography variant="caption" color="text.secondary">Same-day order count</Typography>
              </Stack>
            </Paper>

            <Paper sx={{ p: 2.5, borderRadius: 4 }}>
              <Stack spacing={1.2}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">Top Product</Typography>
                  <StarRoundedIcon color="primary" />
                </Stack>
                <Typography variant="h5">{topProductName}</Typography>
                <Typography variant="caption" color="text.secondary">Highest sold SKU by units</Typography>
              </Stack>
            </Paper>
          </Box>
        ) : null}

        <Box>
          <StoreSettings store={store} userId={profile.userId} />
        </Box>
      </Container>
    </Box>
  );
}
