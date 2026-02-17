import { Box, Container, Paper, Stack, Typography } from "@mui/material";
import { AuthForm } from "@/components/auth-form";

export default function SignupPage() {
  return (
    <Box
      sx={{
        py: { xs: 4, md: 8 },
        background: "radial-gradient(circle at 12% 0%, rgba(11,94,215,0.16), transparent 36%), radial-gradient(circle at 100% 100%, rgba(15,118,110,0.18), transparent 44%)"
      }}
    >
      <Container>
        <Stack direction={{ xs: "column", md: "row" }} spacing={3} alignItems="stretch">
          <Paper className="reveal-up" sx={{ flex: 1, p: { xs: 3, md: 4 }, borderRadius: 4 }}>
            <Typography variant="overline" color="primary" sx={{ fontWeight: 800 }}>
              Launch Faster
            </Typography>
            <Typography variant="h4" sx={{ mt: 1 }}>
              Build a commerce operation that looks enterprise-ready.
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 460 }}>
              Set up your workspace and start managing products, checkout, payment status, and shipping in minutes.
            </Typography>
          </Paper>
          <Box className="reveal-up-delay" sx={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <AuthForm mode="signup" />
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
