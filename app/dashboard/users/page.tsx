import Link from "next/link";
import { Box, Button, Chip, Container, Paper, Stack, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminProfile } from "@/lib/auth/roles";
import { UsersManager } from "@/components/dashboard/users-manager";

type UserRow = {
  id: string;
  email: string;
  role: "admin" | "user";
  is_blocked: boolean;
};

export default async function DashboardUsersPage() {
  await requireAdminProfile();
  const admin = createAdminClient();

  const [{ data: profiles }, { data: usersData, error: usersError }] = await Promise.all([
    admin.from("profiles").select("id, role, is_blocked"),
    admin.auth.admin.listUsers({ page: 1, perPage: 500 })
  ]);

  if (usersError) {
    throw new Error(usersError.message);
  }

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const userRows: UserRow[] = (usersData?.users ?? []).map((user) => {
    const profile = profileMap.get(user.id);
    return {
      id: user.id,
      email: user.email || "unknown@example.com",
      role: (profile?.role as "admin" | "user" | undefined) ?? "user",
      is_blocked: Boolean(profile?.is_blocked)
    };
  });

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
              <Chip label="Access Control" color="primary" variant="outlined" sx={{ mb: 1 }} />
              <Typography variant="h4">Users</Typography>
              <Typography color="text.secondary">View, block, and delete user accounts.</Typography>
            </Box>
            <Link href="/dashboard" style={{ textDecoration: "none" }}>
              <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />}>Back</Button>
            </Link>
          </Stack>
        </Paper>

        <UsersManager initialUsers={userRows} />
      </Container>
    </Box>
  );
}
