import Link from "next/link";
import { notFound } from "next/navigation";
import { Box, Button, Chip, Container, Paper, Stack, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { createClient } from "@/lib/supabase/server";
import { CheckoutForm } from "@/components/store/checkout-form";

export default async function CheckoutPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();

  const { data: store } = await supabase.from("stores").select("id, name").eq("id", storeId).maybeSingle();

  if (!store) {
    notFound();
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
              <Chip label="Checkout" color="primary" variant="outlined" sx={{ mb: 1 }} />
              <Typography variant="h4">Complete Your Order</Typography>
              <Typography color="text.secondary">Secure checkout for {store.name}</Typography>
            </Box>
            <Link href={`/store/${storeId}`} style={{ textDecoration: "none" }}>
              <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />}>Back to Store</Button>
            </Link>
          </Stack>
        </Paper>
        <CheckoutForm storeId={storeId} />
      </Container>
    </Box>
  );
}
