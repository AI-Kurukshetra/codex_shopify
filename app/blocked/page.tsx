import Link from "next/link";
import { Box, Button, Card, CardContent, Container, Stack, Typography } from "@mui/material";
import ContactSupportRoundedIcon from "@mui/icons-material/ContactSupportRounded";

export default function BlockedPage() {
  return (
    <Box sx={{ py: 8 }}>
      <Container maxWidth="sm">
        <Card sx={{ borderRadius: 4 }}>
          <CardContent sx={{ p: { xs: 3, md: 4 } }}>
            <Stack spacing={1.2}>
              <Typography variant="h5">Account Blocked</Typography>
              <Typography color="text.secondary">
                Your account has been blocked by an administrator. Please contact support to restore access.
              </Typography>
            </Stack>
            <Stack direction="row" sx={{ mt: 3 }}>
              <Link href="/auth/login" style={{ textDecoration: "none" }}>
                <Button variant="outlined" startIcon={<ContactSupportRoundedIcon />}>
                  Back to Login
                </Button>
              </Link>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
