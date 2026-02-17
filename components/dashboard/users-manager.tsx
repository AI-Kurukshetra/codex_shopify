"use client";

import { useState } from "react";
import { Alert, Button, Card, CardContent, Chip, Stack, Typography } from "@mui/material";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import DeleteForeverRoundedIcon from "@mui/icons-material/DeleteForeverRounded";

type UserRow = {
  id: string;
  email: string;
  role: "admin" | "user";
  is_blocked: boolean;
};

export function UsersManager({ initialUsers }: { initialUsers: UserRow[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleBlock = async (userId: string, nextBlocked: boolean) => {
    setMessage(null);
    setError(null);
    const response = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_blocked: nextBlocked })
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Failed to update user.");
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_blocked: nextBlocked } : u)));
    setMessage(nextBlocked ? "User blocked." : "User unblocked.");
  };

  const deleteUser = async (userId: string) => {
    if (!window.confirm("Delete this user permanently?")) {
      return;
    }
    setMessage(null);
    setError(null);
    const response = await fetch(`/api/admin/users/${userId}`, {
      method: "DELETE"
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Failed to delete user.");
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    setMessage("User deleted.");
  };

  return (
    <Stack spacing={2}>
      {message ? <Alert severity="success">{message}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {users.map((user) => (
        <Card key={user.id} sx={{ borderRadius: 4 }}>
          <CardContent>
            <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" spacing={1.5}>
              <Stack spacing={0.5}>
                <Typography fontWeight={800}>{user.email}</Typography>
                <Typography variant="caption" color="text.secondary">{user.id}</Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Chip size="small" label={user.role} color={user.role === "admin" ? "secondary" : "default"} />
                <Chip size="small" label={user.is_blocked ? "blocked" : "active"} color={user.is_blocked ? "warning" : "success"} />
                <Button
                  variant="outlined"
                  color={user.is_blocked ? "success" : "warning"}
                  startIcon={<BlockRoundedIcon />}
                  onClick={() => toggleBlock(user.id, !user.is_blocked)}
                >
                  {user.is_blocked ? "Unblock" : "Block"}
                </Button>
                {user.role !== "admin" ? (
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<DeleteForeverRoundedIcon />}
                    onClick={() => deleteUser(user.id)}
                  >
                    Delete
                  </Button>
                ) : null}
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      ))}
      {users.length === 0 ? (
        <Card sx={{ borderRadius: 4 }}>
          <CardContent>
            <Typography color="text.secondary">No users found.</Typography>
          </CardContent>
        </Card>
      ) : null}
    </Stack>
  );
}
