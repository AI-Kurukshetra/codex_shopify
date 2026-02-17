import Link from "next/link";
import { Box, Button, Container, Paper, Stack, Typography } from "@mui/material";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";

export default function HomePage() {
  return (
    <Box
      sx={{
        py: { xs: 6, md: 10 },
        background:
          "radial-gradient(circle at 8% 0%, rgba(11,94,215,0.18), transparent 35%), radial-gradient(circle at 100% 100%, rgba(15,118,110,0.2), transparent 40%)"
      }}
    >
      <Container maxWidth="md">
        <Paper className="reveal-up" sx={{ p: { xs: 3, md: 6 }, borderRadius: 5 }}>
          <Typography variant="overline" color="primary" sx={{ fontWeight: 800 }}>
            Ecommerce Control Platform
          </Typography>
          <Typography variant="h3" sx={{ mt: 1 }}>
            Launch, manage, and scale your store from one professional workspace.
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            Complete commerce workflow: storefront, cart, checkout, inventory, and order operations in one app.
          </Typography>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 4 }}>
            <Link href="/auth/signup" style={{ textDecoration: "none" }}>
              <Button variant="contained" size="large" startIcon={<PersonAddAlt1RoundedIcon />} sx={{ width: { xs: "100%", sm: "auto" } }}>
                Create Account
              </Button>
            </Link>
            <Link href="/auth/login" style={{ textDecoration: "none" }}>
              <Button variant="outlined" size="large" startIcon={<LoginRoundedIcon />} sx={{ width: { xs: "100%", sm: "auto" } }}>
                Login
              </Button>
            </Link>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
