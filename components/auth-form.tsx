"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, Card, CardContent, Chip, Stack, TextField, Typography } from "@mui/material";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import { createClient } from "@/lib/supabase/client";

type Props = {
  mode: "login" | "signup";
};

const AUTH_TIMEOUT_MS = 15000;
const DEMO_EMAIL = "demo@storebuilder.local";
const DEMO_PASSWORD = "demo123456";

async function withTimeout<T>(promise: Promise<T>, label: string, timeoutMs = AUTH_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out. Please try again.`)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim().toLowerCase();

      if (mode === "signup") {
        const { error: signUpError } = await withTimeout(
          supabase.auth.signUp({ email: normalizedEmail, password }),
          "Signup request"
        );
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        setError("Signup successful. Please verify your email if prompted, then log in.");
        router.replace("/auth/login");
        router.refresh();
        return;
      }

      const { error: signInError } = await withTimeout(
        supabase.auth.signInWithPassword({ email: normalizedEmail, password }),
        "Login request"
      );
      if (signInError) {
        setError(signInError.message);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
      return;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Authentication failed. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card sx={{ width: "100%", maxWidth: 480, borderRadius: 4 }}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={1}>
          <Chip
            label={mode === "signup" ? "New Workspace" : "Secure Access"}
            color="primary"
            variant="outlined"
            sx={{ width: "fit-content", fontWeight: 700 }}
          />
          <Typography variant="h5">{mode === "signup" ? "Create Account" : "Welcome Back"}</Typography>
        </Stack>

        <Typography color="text.secondary" sx={{ mt: 1.5 }}>
          {mode === "signup"
            ? "Start managing products, inventory, and checkout from one console."
            : "Sign in to manage your store, orders, and shipping operations."}
        </Typography>

        <Box component="form" onSubmit={submit} sx={{ mt: 3 }}>
          <Stack spacing={2}>
            <TextField
              label="Email Address"
              type="email"
              value={email}
              required
              onChange={(e) => setEmail(e.target.value)}
            />
            <TextField
              label="Password"
              type="password"
              value={password}
              required
              inputProps={{ minLength: 6 }}
              onChange={(e) => setPassword(e.target.value)}
            />

            {error ? <Alert severity={error.startsWith("Signup successful") ? "success" : "error"}>{error}</Alert> : null}

            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              fullWidth
              startIcon={mode === "signup" ? <PersonAddAlt1RoundedIcon /> : <LoginRoundedIcon />}
            >
              {loading ? "Please wait..." : mode === "signup" ? "Sign up" : "Login"}
            </Button>
          </Stack>
        </Box>

        <Typography sx={{ mt: 2.5 }} variant="body2" color="text.secondary">
          {mode === "signup" ? "Already have an account?" : "Need an account?"}{" "}
          <Link href={mode === "signup" ? "/auth/login" : "/auth/signup"}>
            {mode === "signup" ? "Login" : "Sign up"}
          </Link>
        </Typography>
      </CardContent>
    </Card>
  );
}
