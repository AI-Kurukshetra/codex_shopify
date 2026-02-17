"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Pagination,
  Step,
  StepLabel,
  Stepper,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import { Order } from "@/lib/types";
import { formatINR } from "@/lib/utils";

type Props = {
  initialOrders: Order[];
};

const paymentOptions: Array<Order["payment_status"]> = ["pending", "paid", "failed", "refunded"];
const shippingOptions: Array<Order["shipping_status"]> = ["pending", "packed", "shipped", "delivered"];

const shippingProgressOrder: Array<Order["shipping_status"]> = ["pending", "packed", "shipped", "delivered"];

const getOrderTimelineLabels = (order: Order) => {
  const shippingStep = shippingProgressOrder.indexOf(order.shipping_status);
  return [
    {
      title: "Order placed",
      detail: new Date(order.created_at).toLocaleDateString()
    },
    {
      title: "Payment",
      detail: order.payment_status
    },
    {
      title: "Packed",
      detail: shippingStep >= 1 ? "Completed" : "Pending"
    },
    {
      title: "Shipped",
      detail:
        shippingStep >= 2
          ? order.courier_name
            ? `${order.courier_name}${order.tracking_id ? ` (${order.tracking_id})` : ""}`
            : "In transit"
          : "Pending"
    },
    {
      title: "Delivered",
      detail: shippingStep >= 3 ? "Completed" : "Pending"
    }
  ];
};

const getTimelineStep = (order: Order) => {
  if (order.payment_status !== "paid" && order.payment_status !== "refunded") {
    return 0;
  }

  const shippingStep = shippingProgressOrder.indexOf(order.shipping_status);
  if (shippingStep <= 0) return 1;
  if (shippingStep === 1) return 2;
  if (shippingStep === 2) return 3;
  return 4;
};

const getStepColor = (order: Order, index: number) => {
  const activeStep = getTimelineStep(order);
  if (order.payment_status === "failed" && index === 1) {
    return "error.main";
  }
  if (index < activeStep) {
    return "success.main";
  }
  if (index === activeStep) {
    return "primary.main";
  }
  return "text.disabled";
};

export function OrdersManager({ initialOrders }: Props) {
  const pageSize = 5;
  const [orders, setOrders] = useState(initialOrders);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingSaveOrder, setPendingSaveOrder] = useState<Order | null>(null);
  const pageCount = Math.max(1, Math.ceil(orders.length / pageSize));
  const visibleOrders = orders.slice((page - 1) * pageSize, page * pageSize);

  const updateOrder = async (order: Order) => {
    setError(null);
    setSuccess(null);
    const response = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        payment_status: order.payment_status,
        shipping_status: order.shipping_status,
        courier_name: order.courier_name,
        tracking_id: order.tracking_id
      })
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Failed to update order.");
      return;
    }

    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, ...data.order } : o)));
    setSuccess(`Order ${order.id} updated.`);
  };

  return (
    <Stack spacing={2.5}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {success ? <Alert severity="success">{success}</Alert> : null}

      {visibleOrders.map((order) => (
        <Card key={order.id} sx={{ borderRadius: 4 }}>
          <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
            <Stack spacing={2}>
              <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" spacing={1}>
                <Box>
                  <Typography variant="h6">Order {order.id}</Typography>
                  <Typography color="text.secondary" variant="body2">{new Date(order.created_at).toLocaleString()}</Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <Chip size="small" label={order.payment_status} color={order.payment_status === "paid" ? "success" : "default"} />
                  <Typography fontWeight={700}>{formatINR(order.total)}</Typography>
                </Stack>
              </Stack>
              <Typography color="text.secondary">{order.customer_email} | {order.customer_phone || "No phone"}</Typography>

              <Box sx={{ p: 1.8, borderRadius: 2.5, bgcolor: "action.hover" }}>
                <Typography variant="subtitle2" sx={{ mb: 1.2 }}>Timeline</Typography>
                <Stepper activeStep={getTimelineStep(order)} alternativeLabel>
                  {getOrderTimelineLabels(order).map((event, index) => (
                    <Step key={`${order.id}-${event.title}`}>
                      <StepLabel
                        StepIconProps={{
                          sx: {
                            color: getStepColor(order, index),
                            "&.Mui-completed": { color: getStepColor(order, index) },
                            "&.Mui-active": { color: getStepColor(order, index) }
                          }
                        }}
                      >
                        <Typography variant="caption" fontWeight={700} sx={{ color: getStepColor(order, index) }}>
                          {event.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                          {event.detail}
                        </Typography>
                      </StepLabel>
                    </Step>
                  ))}
                </Stepper>
              </Box>

              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  label="Payment Status"
                  value={order.payment_status}
                  onChange={(e) =>
                    setOrders((prev) =>
                      prev.map((o) =>
                        o.id === order.id ? { ...o, payment_status: e.target.value as Order["payment_status"] } : o
                      )
                    )
                  }
                >
                  {paymentOptions.map((option) => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  fullWidth
                  label="Shipping Status"
                  value={order.shipping_status}
                  onChange={(e) =>
                    setOrders((prev) =>
                      prev.map((o) =>
                        o.id === order.id ? { ...o, shipping_status: e.target.value as Order["shipping_status"] } : o
                      )
                    )
                  }
                >
                  {shippingOptions.map((option) => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </TextField>
              </Stack>

              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Courier Name"
                  value={order.courier_name ?? ""}
                  onChange={(e) =>
                    setOrders((prev) =>
                      prev.map((o) => (o.id === order.id ? { ...o, courier_name: e.target.value || null } : o))
                    )
                  }
                />
                <TextField
                  fullWidth
                  label="Tracking ID"
                  value={order.tracking_id ?? ""}
                  onChange={(e) =>
                    setOrders((prev) =>
                      prev.map((o) => (o.id === order.id ? { ...o, tracking_id: e.target.value || null } : o))
                    )
                  }
                />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} flexWrap="wrap">
                <Button
                  variant="contained"
                  onClick={() => setPendingSaveOrder(order)}
                  sx={{ width: { xs: "100%", sm: "fit-content" } }}
                  startIcon={<SaveRoundedIcon />}
                >
                  Save Status
                </Button>
                <Link href={`/dashboard/orders/${order.id}/invoice`} target="_blank" style={{ textDecoration: "none" }}>
                  <Button variant="outlined" startIcon={<DescriptionRoundedIcon />}>
                    Invoice
                  </Button>
                </Link>
                <Link href={`/dashboard/orders/${order.id}/packing-slip`} target="_blank" style={{ textDecoration: "none" }}>
                  <Button variant="outlined" startIcon={<LocalShippingRoundedIcon />}>
                    Packing Slip
                  </Button>
                </Link>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      ))}

      {orders.length === 0 ? (
        <Card sx={{ borderRadius: 4 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography color="text.secondary">No orders yet.</Typography>
          </CardContent>
        </Card>
      ) : null}

      {orders.length > pageSize ? (
        <Stack alignItems="center" sx={{ pt: 0.5 }}>
          <Pagination
            color="primary"
            page={page}
            count={pageCount}
            onChange={(_, nextPage) => setPage(nextPage)}
            sx={(theme) => ({
              "& .MuiPaginationItem-root": {
                color: theme.palette.mode === "dark" ? "#f8fafc" : theme.palette.text.primary,
                borderColor: theme.palette.mode === "dark" ? "rgba(248,250,252,0.45)" : theme.palette.divider,
                bgcolor: theme.palette.mode === "dark" ? "rgba(15,23,42,0.8)" : theme.palette.background.paper
              },
              "& .MuiPaginationItem-root:hover": {
                bgcolor: theme.palette.mode === "dark" ? "rgba(30,41,59,0.95)" : "action.hover"
              },
              "& .Mui-selected": {
                color: "#ffffff !important",
                bgcolor: `${theme.palette.primary.main} !important`,
                borderColor: `${theme.palette.primary.main} !important`
              }
            })}
          />
        </Stack>
      ) : null}

      <Dialog open={Boolean(pendingSaveOrder)} onClose={() => setPendingSaveOrder(null)}>
        <DialogTitle>Confirm Save</DialogTitle>
        <DialogContent>
          <Typography variant="body2">Save order status changes?</Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => setPendingSaveOrder(null)}>Cancel</Button>
          <Button
            variant="contained"
            startIcon={<SaveRoundedIcon />}
            onClick={async () => {
              if (!pendingSaveOrder) return;
              await updateOrder(pendingSaveOrder);
              setPendingSaveOrder(null);
            }}
          >
            Confirm Save
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
