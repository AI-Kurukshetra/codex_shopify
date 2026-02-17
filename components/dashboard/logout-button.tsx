"use client";

import { useRouter } from "next/navigation";
import { Button, SxProps, Theme } from "@mui/material";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton({ sx }: { sx?: SxProps<Theme> }) {
  const router = useRouter();

  const onLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <Button type="button" variant="outlined" onClick={onLogout} sx={sx} startIcon={<LogoutRoundedIcon />}>
      Logout
    </Button>
  );
}
