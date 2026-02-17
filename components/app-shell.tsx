"use client";

import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from "@mui/material";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import { LogoutButton } from "@/components/dashboard/logout-button";
import { useThemeMode } from "@/components/mui-theme-provider";
import { createClient } from "@/lib/supabase/client";

export function AppShell({ children }: { children: ReactNode }) {
  const { mode, toggleMode } = useThemeMode();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    const syncAuthState = async () => {
      try {
        const {
          data: { user }
        } = await supabase.auth.getUser();
        if (!active) return;

        if (!user) {
          setIsAuthenticated(false);
          return;
        }

        setIsAuthenticated(Boolean(user));
      } catch {
        if (!active) return;
        setIsAuthenticated(false);
      }
    };

    void syncAuthState();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      if (!session?.user) {
        setIsAuthenticated(false);
        return;
      }
      setIsAuthenticated(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <AppBar
        position="sticky"
        color="default"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider", bgcolor: mode === "light" ? "rgba(255,255,255,0.86)" : "rgba(2,6,23,0.78)" }}
      >
        <Container>
          <Toolbar disableGutters sx={{ justifyContent: "space-between", minHeight: { xs: 72, md: 78 } }}>
            <Stack spacing={0.2}>
              <Link href="/" style={{ textDecoration: "none", color: "inherit" }}>
                <Typography variant="h6">Store Builder Pro</Typography>
              </Link>
              <Typography variant="caption" color="text.secondary">
                Commerce Operations Platform
              </Typography>
            </Stack>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: "flex-end" }}>
              {isAuthenticated ? (
                <Link href="/dashboard" style={{ textDecoration: "none" }}>
                  <Button variant="outlined" startIcon={<DashboardRoundedIcon />}>Dashboard</Button>
                </Link>
              ) : null}
              <Button
                variant="outlined"
                startIcon={mode === "light" ? <DarkModeRoundedIcon /> : <LightModeRoundedIcon />}
                onClick={toggleMode}
              >
                {mode === "light" ? "Dark" : "Light"} Mode
              </Button>
              {isAuthenticated ? <LogoutButton sx={{ minWidth: 154, width: 154, height: 44 }} /> : null}
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      <Box component="main" sx={{ flex: 1 }}>
        {children}
      </Box>

      <Box component="footer" sx={{ borderTop: 1, borderColor: "divider", bgcolor: "background.paper" }}>
        <Container sx={{ py: 2.5, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
          <Typography variant="body2" color="text.secondary">
            Professional commerce workspace for conversion-focused teams.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Store Builder Pro | Competition Build
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
