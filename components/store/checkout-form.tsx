"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  MenuItem,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CreditCardRoundedIcon from "@mui/icons-material/CreditCardRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import LocalOfferRoundedIcon from "@mui/icons-material/LocalOfferRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import { useCart } from "@/components/store/cart-context";
import { applyCoupon, formatINR, getCheckoutDraftKey } from "@/lib/utils";

type Props = {
  storeId: string;
};

type AddressForm = {
  full_name: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  email: string;
  phone: string;
};

const countryOptions = ["India", "United States", "United Kingdom", "Canada", "UAE"];

const stateCityMap: Record<string, string[]> = {
  Maharashtra: ["Mumbai", "Pune", "Nagpur"],
  Karnataka: ["Bengaluru", "Mysuru", "Mangaluru"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai"],
  Telangana: ["Hyderabad", "Warangal", "Nizamabad"],
  Gujarat: ["Ahmedabad", "Surat", "Vadodara"],
  Delhi: ["New Delhi"]
};

const initialForm: AddressForm = {
  full_name: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
  email: "",
  phone: ""
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function CheckoutForm({ storeId }: Props) {
  const { getStoreItems } = useCart();
  const items = getStoreItems(storeId);

  const units = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);

  const cityOptions = form.state ? stateCityMap[form.state] ?? [] : [];

  useEffect(() => {
    if (form.city && !cityOptions.includes(form.city)) {
      setForm((prev) => ({ ...prev, city: "" }));
    }
  }, [form.city, cityOptions]);

  const validateForm = () => {
    if (!emailRegex.test(form.email.trim())) return "Enter a valid email address.";
    if (!form.full_name.trim() || form.full_name.trim().length < 3) return "Full name must be at least 3 characters.";
    if (!form.line1.trim()) return "Address line 1 is required.";
    if (!form.state) return "Please select a state.";
    if (!form.city) return "Please select a city.";
    if (!form.country) return "Please select a country.";
    if (!/^\d{5,6}$/.test(form.postal_code.trim())) return "Postal code must be 5 or 6 digits.";
    if (form.phone.trim() && !/^\+?[0-9\-\s]{8,15}$/.test(form.phone.trim())) return "Enter a valid phone number or leave it empty.";
    return null;
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(getCheckoutDraftKey(storeId));
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<AddressForm> & { coupon_code?: string | null };
      setForm((prev) => ({
        ...prev,
        email: parsed.email || prev.email,
        full_name: parsed.full_name || prev.full_name,
        phone: parsed.phone || prev.phone
      }));
      if (parsed.coupon_code) {
        setCouponInput(parsed.coupon_code);
      }
      setDraftRestored(true);
    } catch {
      // no-op
    }
  }, [storeId]);

  useEffect(() => {
    try {
      const payload = {
        email: form.email,
        full_name: form.full_name,
        phone: form.phone,
        coupon_code: couponCode,
        updated_at: new Date().toISOString()
      };
      window.localStorage.setItem(getCheckoutDraftKey(storeId), JSON.stringify(payload));
    } catch {
      // no-op
    }
  }, [storeId, form.email, form.full_name, form.phone, couponCode]);

  const couponResult = applyCoupon(subtotal, couponCode);
  const discount = couponResult.isValid ? couponResult.discount : 0;
  const finalTotal = Number((subtotal - discount).toFixed(2));

  const createOrderAndRedirectToPayu = async () => {
    setLoading(true);
    setError(null);

    try {
      const createOrderResponse = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          store_id: storeId,
          items: items.map((item) => ({ product_id: item.product_id, quantity: item.quantity })),
          customer_email: form.email,
          customer_phone: form.phone || null,
          payment_status: "pending",
          coupon_code: couponCode,
          shipping_address: {
            full_name: form.full_name,
            line1: form.line1,
            line2: form.line2 || undefined,
            city: form.city,
            state: form.state,
            postal_code: form.postal_code,
            country: form.country
          }
        })
      });

      const createOrderData = await createOrderResponse.json();

      if (!createOrderResponse.ok) {
        setError(createOrderData.error || "Failed to create order.");
        setLoading(false);
        return;
      }

      const createPaymentResponse = await fetch("/api/payu/create-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          order_id: createOrderData.order_id,
          store_id: storeId,
          customer_name: form.full_name,
          customer_email: form.email,
          customer_phone: form.phone || null
        })
      });

      const createPaymentData = await createPaymentResponse.json();
      if (!createPaymentResponse.ok) {
        setError(createPaymentData.error || "Failed to initialize payment.");
        setLoading(false);
        return;
      }

      if (createPaymentData.mode === "demo" && createPaymentData.redirect_url) {
        try {
          window.localStorage.removeItem(getCheckoutDraftKey(storeId));
        } catch {
          // no-op
        }
        window.location.href = createPaymentData.redirect_url as string;
        return;
      }

      if (!createPaymentData.action || !createPaymentData.fields) {
        setError("Invalid payment gateway response.");
        setLoading(false);
        return;
      }

      const formElement = document.createElement("form");
      formElement.method = "POST";
      formElement.action = createPaymentData.action as string;

      Object.entries(createPaymentData.fields as Record<string, string>).forEach(([key, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = value;
        formElement.appendChild(input);
      });

      document.body.appendChild(formElement);
      try {
        window.localStorage.removeItem(getCheckoutDraftKey(storeId));
      } catch {
        // no-op
      }
      formElement.submit();
    } catch {
      setError("Network error while initializing payment. Please retry.");
      setLoading(false);
    }
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (items.length === 0) {
      setError("Cart is empty.");
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setCouponError(null);
    await createOrderAndRedirectToPayu();
  };

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" }, gap: 3 }}>
      <Card className="reveal-up-delay" sx={{ borderRadius: 4 }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stepper activeStep={1} alternativeLabel sx={{ mb: 3 }}>
            <Step><StepLabel>Cart</StepLabel></Step>
            <Step><StepLabel>Shipping</StepLabel></Step>
            <Step><StepLabel>Payment</StepLabel></Step>
          </Stepper>

          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Stack spacing={0.75}>
              <Chip label="Secure Checkout" size="small" color="primary" variant="outlined" sx={{ width: "fit-content" }} />
              <Typography variant="h5">Shipping + Payment</Typography>
            </Stack>
            <Link href={`/store/${storeId}`} style={{ textDecoration: "none" }}>
              <Button variant="outlined" size="small" startIcon={<ArrowBackRoundedIcon />}>Back to Cart</Button>
            </Link>
          </Stack>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Complete shipping details and continue with PayU secure payment.
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1.5 }}>
            <Chip icon={<VerifiedUserRoundedIcon />} label="100% Secure Payments" variant="outlined" color="primary" />
            <Chip icon={<AutorenewRoundedIcon />} label="7-Day Easy Returns" variant="outlined" />
            <Chip icon={<LocalShippingRoundedIcon />} label="Fast Dispatch" variant="outlined" />
          </Stack>
          {draftRestored ? <Alert severity="info" sx={{ mt: 1.5 }}>Recovered your saved checkout details.</Alert> : null}

          <Box component="form" onSubmit={submitOrder} sx={{ mt: 3, display: "grid", gap: 2 }}>
            <TextField label="Email" type="email" required value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} />
            <TextField label="Phone (optional)" value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))} />
            <TextField label="Full Name" required value={form.full_name} onChange={(e) => setForm((prev) => ({ ...prev, full_name: e.target.value }))} />
            <TextField label="Address Line 1" required value={form.line1} onChange={(e) => setForm((prev) => ({ ...prev, line1: e.target.value }))} />
            <TextField label="Address Line 2 (optional)" value={form.line2} onChange={(e) => setForm((prev) => ({ ...prev, line2: e.target.value }))} />

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <TextField
                select
                label="Country"
                value={form.country}
                onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value }))}
              >
                {countryOptions.map((country) => (
                  <MenuItem key={country} value={country}>{country}</MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="State"
                value={form.state}
                onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value, city: "" }))}
              >
                {Object.keys(stateCityMap).map((state) => (
                  <MenuItem key={state} value={state}>{state}</MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="City"
                value={form.city}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                disabled={!form.state}
              >
                {cityOptions.map((city) => (
                  <MenuItem key={city} value={city}>{city}</MenuItem>
                ))}
              </TextField>
              <TextField label="Postal Code" required value={form.postal_code} onChange={(e) => setForm((prev) => ({ ...prev, postal_code: e.target.value }))} />
            </Box>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField
                label="Coupon Code"
                value={couponInput}
                placeholder="SAVE10 | FLAT200 | WELCOME15"
                onChange={(e) => setCouponInput(e.target.value)}
                sx={{ maxWidth: { sm: 260 } }}
              />
              <Button
                type="button"
                variant="outlined"
                startIcon={<LocalOfferRoundedIcon />}
                onClick={() => {
                  const normalized = couponInput.trim().toUpperCase();
                  if (!normalized) {
                    setCouponCode(null);
                    setCouponError(null);
                    return;
                  }
                  const result = applyCoupon(subtotal, normalized);
                  if (!result.isValid) {
                    setCouponCode(null);
                    setCouponError(result.message || "Invalid coupon code.");
                    return;
                  }
                  setCouponCode(result.normalizedCode);
                  setCouponError(null);
                }}
              >
                Apply
              </Button>
            </Stack>

            {couponCode && couponResult.isValid ? (
              <Alert severity="success">Coupon {couponCode} applied. {couponResult.message}</Alert>
            ) : null}
            {couponError ? <Alert severity="warning">{couponError}</Alert> : null}

            {error ? <Alert severity="error">{error}</Alert> : null}

            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{ width: { xs: "100%", sm: "fit-content" } }}
              startIcon={<CreditCardRoundedIcon />}
            >
              {loading ? "Opening Payment..." : "Pay Securely"}
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Card className="reveal-up-delay" sx={{ height: "fit-content", position: { lg: "sticky" }, top: { lg: 96 }, borderRadius: 4 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <LockRoundedIcon color="primary" fontSize="small" />
            <Typography variant="h6">Order Summary</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">{units} item(s)</Typography>
          <Stack spacing={1} sx={{ mt: 2 }}>
            {items.map((item) => (
              <Stack key={item.product_id} direction="row" justifyContent="space-between">
                <Typography variant="body2">{item.name} x {item.quantity}</Typography>
                <Typography variant="body2">{formatINR(item.price * item.quantity)}</Typography>
              </Stack>
            ))}
          </Stack>
          <Stack spacing={1} sx={{ mt: 2 }}>
            <Stack direction="row" justifyContent="space-between"><Typography>Subtotal</Typography><Typography>{formatINR(subtotal)}</Typography></Stack>
            <Stack direction="row" justifyContent="space-between"><Typography>Discount</Typography><Typography color={discount > 0 ? "success.main" : "text.secondary"}>- {formatINR(discount)}</Typography></Stack>
            <Stack direction="row" justifyContent="space-between"><Typography>Shipping</Typography><Typography>{formatINR(0)}</Typography></Stack>
            <Stack direction="row" justifyContent="space-between"><Typography>Tax</Typography><Typography>{formatINR(0)}</Typography></Stack>
            <Stack direction="row" justifyContent="space-between"><Typography fontWeight={700}>Total</Typography><Typography fontWeight={700}>{formatINR(finalTotal)}</Typography></Stack>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
