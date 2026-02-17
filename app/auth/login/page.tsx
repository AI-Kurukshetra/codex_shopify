import { Box, Container, Paper, Stack, Typography } from "@mui/material";
import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return (
    <Box
      sx={{
        py: { xs: 4, md: 8 },
        background: "radial-gradient(circle at 8% 0%, rgba(11,94,215,0.14), transparent 34%), radial-gradient(circle at 100% 100%, rgba(15,118,110,0.16), transparent 38%)"
      }}
    >
      <Container>
        <Stack direction={{ xs: "column", md: "row" }} spacing={3} alignItems="stretch">
          <Paper className="reveal-up" sx={{ flex: 1, p: { xs: 3, md: 4 }, borderRadius: 4 }}>
            <Typography variant="overline" color="primary" sx={{ fontWeight: 800 }}>
              Seller Portal
            </Typography>
            <Typography variant="h4" sx={{ mt: 1 }}>
              Run your store with full operational clarity.
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 460 }}>
              Manage catalog updates, track order flow, and monitor checkout performance from one dashboard.
            </Typography>
          </Paper>
          <Box className="reveal-up-delay" sx={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <AuthForm mode="login" />
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
