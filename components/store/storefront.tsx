"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  Container,
  Divider,
  MenuItem,
  Pagination,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import AddShoppingCartRoundedIcon from "@mui/icons-material/AddShoppingCartRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import LocalMallRoundedIcon from "@mui/icons-material/LocalMallRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ImageNotSupportedRoundedIcon from "@mui/icons-material/ImageNotSupportedRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import SortRoundedIcon from "@mui/icons-material/SortRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import WorkspacePremiumRoundedIcon from "@mui/icons-material/WorkspacePremiumRounded";
import { Product, Store } from "@/lib/types";
import { useCart } from "@/components/store/cart-context";
import { formatINR, getCheckoutDraftKey } from "@/lib/utils";

type Props = {
  store: Store;
  products: Product[];
  bestSellerIds: string[];
};

export function Storefront({ store, products, bestSellerIds }: Props) {
  const pageSize = 8;
  const { addItem, getStoreItems, updateQuantity, removeItem } = useCart();
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "name_asc">("newest");
  const [page, setPage] = useState(1);
  const [hasDraftCheckout, setHasDraftCheckout] = useState(false);
  const cartItems = getStoreItems(store.id);
  const cartUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const base = normalizedQuery
      ? products.filter((product) => product.name.toLowerCase().includes(normalizedQuery))
      : products;

    const sorted = [...base];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === "name_asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }
    return sorted;
  }, [products, query, sortBy]);

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const visibleProducts = useMemo(
    () => filteredProducts.slice((page - 1) * pageSize, page * pageSize),
    [filteredProducts, page]
  );

  useEffect(() => {
    setPage(1);
  }, [query, sortBy]);

  useEffect(() => {
    if (page > pageCount) {
      setPage(pageCount);
    }
  }, [page, pageCount]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(getCheckoutDraftKey(store.id));
      if (!raw) return;
      const parsed = JSON.parse(raw) as { email?: string };
      setHasDraftCheckout(Boolean(parsed.email));
    } catch {
      setHasDraftCheckout(false);
    }
  }, [store.id]);

  return (
    <Box
      sx={{
        py: { xs: 3, md: 5 },
        background:
          "radial-gradient(circle at 10% 0%, rgba(11,94,215,0.12), transparent 36%), radial-gradient(circle at 100% 100%, rgba(15,118,110,0.12), transparent 45%)"
      }}
    >
      <Container>
        <Card
          className="reveal-up"
          sx={{
            mb: 3,
            borderRadius: 4,
            border: "1px solid",
            borderColor: "divider",
            background: (theme) =>
              theme.palette.mode === "light"
                ? "linear-gradient(135deg, #e3f2fd 0%, #ffffff 55%, #e0f2f1 100%)"
                : "linear-gradient(135deg, #1e293b 0%, #0f172a 65%, #0b3b3b 100%)"
          }}
        >
          <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
            <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" spacing={2} alignItems={{ md: "center" }}>
              <Box>
                <Chip label="Public Storefront" color="primary" variant="outlined" sx={{ mb: 1 }} />
                <Typography variant="h4">{store.name}</Typography>
                {store.description ? <Typography color="text.secondary" sx={{ mt: 1 }}>{store.description}</Typography> : null}
              </Box>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Link href="/dashboard" style={{ textDecoration: "none" }}>
                  <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />}>Back to Dashboard</Button>
                </Link>
                <Link href={`/store/${store.id}/checkout`} style={{ textDecoration: "none" }}>
                  <Button variant="contained" startIcon={<LocalMallRoundedIcon />}>Go to Checkout</Button>
                </Link>
              </Stack>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1.5 }}>
              <Chip icon={<VerifiedUserRoundedIcon />} label="Secure Checkout" variant="outlined" color="primary" />
              <Chip icon={<AutorenewRoundedIcon />} label="Easy Returns" variant="outlined" />
              <Chip icon={<LocalShippingRoundedIcon />} label="Fast Dispatch" variant="outlined" />
            </Stack>
            {hasDraftCheckout ? (
              <Alert severity="info" sx={{ mt: 1.5 }}>
                You have an in-progress checkout. Continue from where you left off.
              </Alert>
            ) : null}
          </CardContent>
        </Card>

        <Box sx={{ mt: 3, display: "grid", gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" }, gap: 3 }}>
          <Box sx={{ display: "grid", gap: 2 }}>
            <Card sx={{ borderRadius: 4 }}>
              <CardContent sx={{ p: 2 }}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                  <TextField
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search products"
                    InputProps={{ startAdornment: <SearchRoundedIcon sx={{ mr: 1, color: "text.secondary" }} /> }}
                  />
                  <TextField
                    select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "newest" | "price_asc" | "price_desc" | "name_asc")}
                    sx={{ minWidth: { sm: 220 } }}
                    InputProps={{ startAdornment: <SortRoundedIcon sx={{ mr: 1, color: "text.secondary" }} /> }}
                  >
                    <MenuItem value="newest">Newest</MenuItem>
                    <MenuItem value="price_asc">Price: Low to High</MenuItem>
                    <MenuItem value="price_desc">Price: High to Low</MenuItem>
                    <MenuItem value="name_asc">Name: A to Z</MenuItem>
                  </TextField>
                </Stack>
              </CardContent>
            </Card>

            {filteredProducts.length === 0 ? (
              <Card sx={{ borderRadius: 4 }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography color="text.secondary">No products match your search.</Typography>
                </CardContent>
              </Card>
            ) : null}

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              {visibleProducts.map((product) => (
              <Card
                key={product.id}
                sx={{
                  height: "100%",
                  borderRadius: 4,
                  border: "1px solid",
                  borderColor: "divider",
                  transition: "transform 0.2s ease, box-shadow 0.2s ease",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: 6
                  }
                }}
              >
                <CardMedia sx={{ position: "relative", height: 220, bgcolor: "grey.100", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {product.image_url ? (
                    <Image src={product.image_url} alt={product.name} fill style={{ objectFit: "cover" }} sizes="(max-width: 768px) 100vw, 50vw" />
                  ) : (
                    <ImageNotSupportedRoundedIcon color="disabled" sx={{ fontSize: 42 }} />
                  )}
                </CardMedia>
                <CardContent sx={{ p: 2.5, pb: 1.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="h6">{product.name}</Typography>
                    <Stack direction="row" spacing={0.8} alignItems="center">
                      {bestSellerIds.includes(product.id) ? (
                        <Chip
                          size="small"
                          icon={<WorkspacePremiumRoundedIcon />}
                          label="Best Seller"
                          color="secondary"
                        />
                      ) : null}
                      <Chip
                        size="small"
                        label={product.stock < 1 ? "Out of Stock" : product.stock <= 5 ? `Low Stock: ${product.stock}` : `Stock: ${product.stock}`}
                        color={product.stock < 1 ? "default" : product.stock <= 5 ? "warning" : "success"}
                      />
                    </Stack>
                  </Stack>
                  <Typography sx={{ mt: 1, fontWeight: 700 }}>{formatINR(product.price)}</Typography>
                </CardContent>
                <CardActions sx={{ px: 2.5, pb: 2.5, pt: 0 }}>
                  <Button
                    sx={{ minHeight: 46, visibility: "visible" }}
                    fullWidth
                    variant="contained"
                    startIcon={<AddShoppingCartRoundedIcon />}
                    disabled={product.stock < 1}
                    onClick={() =>
                      addItem({
                        product_id: product.id,
                        name: product.name,
                        price: product.price,
                        image_url: product.image_url,
                        quantity: 1,
                        stock: product.stock,
                        store_id: store.id
                      })
                    }
                  >
                    {product.stock < 1 ? "Out of Stock" : "Add to Cart"}
                  </Button>
                </CardActions>
              </Card>
              ))}
            </Box>

            {filteredProducts.length > pageSize ? (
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
          </Box>

          <Card sx={{ height: "fit-content", position: { lg: "sticky" }, top: { lg: 96 }, borderRadius: 4 }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="h6">Cart</Typography>
                <Badge color="primary" badgeContent={cartUnits} showZero>
                  <Typography variant="body2" color="text.secondary">items</Typography>
                </Badge>
              </Stack>

              <Stack spacing={1.5} sx={{ mt: 2 }}>
                {cartItems.map((item) => (
                  <Box key={item.product_id}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Typography fontWeight={600}>{item.name}</Typography>
                      <Chip
                        size="small"
                        label={item.stock < 1 ? "Out of Stock" : item.stock <= 5 ? `Only ${item.stock} left` : "In Stock"}
                        color={item.stock < 1 ? "default" : item.stock <= 5 ? "warning" : "success"}
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">{formatINR(item.price)} each</Typography>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        aria-label={`Decrease quantity for ${item.name}`}
                        onClick={() => updateQuantity(item.product_id, Math.max(1, item.quantity - 1))}
                      >
                        <RemoveRoundedIcon fontSize="small" />
                      </Button>
                      <Typography>{item.quantity}</Typography>
                      <Button
                        size="small"
                        variant="outlined"
                        aria-label={`Increase quantity for ${item.name}`}
                        disabled={item.quantity >= item.stock}
                        onClick={() => updateQuantity(item.product_id, Math.min(item.stock, item.quantity + 1))}
                      >
                        <AddRoundedIcon fontSize="small" />
                      </Button>
                      <Button size="small" color="error" variant="outlined" onClick={() => removeItem(item.product_id)} startIcon={<DeleteOutlineRoundedIcon />}>Remove</Button>
                    </Stack>
                    {item.quantity >= item.stock ? (
                      <Typography variant="caption" color="warning.main" sx={{ mt: 0.6, display: "block" }}>
                        Max available quantity reached.
                      </Typography>
                    ) : null}
                    <Divider sx={{ mt: 1.5 }} />
                  </Box>
                ))}

                {cartItems.length === 0 ? <Typography color="text.secondary">Your cart is empty.</Typography> : null}
              </Stack>

              <Stack direction="row" justifyContent="space-between" sx={{ mt: 2 }}>
                <Typography>Subtotal</Typography>
                <Typography fontWeight={700}>{formatINR(subtotal)}</Typography>
              </Stack>

              <Link href={`/store/${store.id}/checkout`} style={{ textDecoration: "none" }}>
                <Button variant="contained" fullWidth sx={{ mt: 2 }} disabled={cartItems.length === 0} endIcon={<ArrowForwardRoundedIcon />}>
                  Continue to Shipping ({cartUnits})
                </Button>
              </Link>
            </CardContent>
          </Card>
        </Box>
      </Container>
    </Box>
  );
}
