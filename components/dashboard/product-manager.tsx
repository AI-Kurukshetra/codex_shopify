"use client";

import Image from "next/image";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Pagination,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import AutoFixHighRoundedIcon from "@mui/icons-material/AutoFixHighRounded";
import { createClient } from "@/lib/supabase/client";
import { Product } from "@/lib/types";
import { formatINR, slugify } from "@/lib/utils";

type Props = {
  initialProducts: Product[];
  storeId: string;
  userId: string;
};

type ProductForm = {
  name: string;
  slug: string;
  meta_title: string;
  meta_description: string;
  price: string;
  stock: string;
  image_file: File | null;
};

type AiTone = "premium" | "friendly" | "technical";

type AiDraft = {
  shortDescription: string;
  highlights: string[];
  metaTitle: string;
  metaDescription: string;
};

const emptyForm: ProductForm = {
  name: "",
  slug: "",
  meta_title: "",
  meta_description: "",
  price: "",
  stock: "10",
  image_file: null
};

const categoryOptions = [
  "Fashion",
  "Electronics",
  "Home",
  "Fitness",
  "Accessories",
  "Office"
];

function generateAiDraft(input: { name: string; category: string; tone: AiTone; price?: number | null }): AiDraft {
  const baseName = input.name.trim();
  const category = input.category || "General";
  const toneLine =
    input.tone === "premium"
      ? "crafted for customers who value detail, finish, and lasting quality"
      : input.tone === "technical"
        ? "engineered with practical performance, reliability, and usability in mind"
        : "designed for everyday comfort, simple use, and dependable value";
  const priceLine = input.price && Number.isFinite(input.price) ? `Priced at ${formatINR(Number(input.price))}.` : "";

  const shortDescription = `${baseName} is a ${category.toLowerCase()} essential ${toneLine}. ${priceLine} It combines a clean design with daily utility, helping your customers make a confident purchase quickly.`;
  const highlights = [
    `Built for ${category.toLowerCase()} shoppers with clear value positioning`,
    "Comfortable daily-use fit and practical functionality",
    "Quality-focused materials and finish for better perceived value",
    "Balanced pricing strategy for conversion and repeat purchase",
    "Store-ready listing copy optimized for quick customer trust"
  ];
  const metaTitle = `${baseName} | ${category} Essentials`;
  const metaDescription = `${baseName} delivers trusted ${category.toLowerCase()} performance with quality, comfort, and value. Shop now for fast dispatch and secure checkout.`;

  return { shortDescription, highlights, metaTitle, metaDescription };
}

export function ProductManager({ initialProducts, storeId, userId }: Props) {
  const pageSize = 6;
  const [products, setProducts] = useState(initialProducts);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [aiCategory, setAiCategory] = useState("Fashion");
  const [aiTone, setAiTone] = useState<AiTone>("premium");
  const [aiDraft, setAiDraft] = useState<AiDraft | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingSaveProduct, setPendingSaveProduct] = useState<Product | null>(null);
  const pageCount = Math.max(1, Math.ceil(products.length / pageSize));
  const paginatedProducts = useMemo(
    () => products.slice((page - 1) * pageSize, page * pageSize),
    [products, page]
  );

  useEffect(() => {
    if (page > pageCount) {
      setPage(pageCount);
    }
  }, [page, pageCount]);

  const uploadImage = async (file: File) => {
    const supabase = createClient();
    const ext = file.name.split(".").pop() || "jpg";
    const fileName = `${userId}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage.from("product-images").upload(fileName, file, {
      upsert: false,
      cacheControl: "3600"
    });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const { data } = supabase.storage.from("product-images").getPublicUrl(fileName);
    return data.publicUrl;
  };

  const addProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (!form.image_file) {
        throw new Error("Product image is required.");
      }

      const supabase = createClient();
      let imageUrl: string | null = null;

      imageUrl = await uploadImage(form.image_file);

      const payload = {
        store_id: storeId,
        name: form.name,
        slug: form.slug ? slugify(form.slug) : null,
        meta_title: form.meta_title || null,
        meta_description: form.meta_description || null,
        price: Number(form.price),
        stock: Number(form.stock),
        image_url: imageUrl
      };

      let { data, error: insertError } = await supabase
        .from("products")
        .insert(payload)
        .select("*")
        .single();

      if (insertError && /column .* does not exist/i.test(insertError.message)) {
        const fallbackPayload = {
          store_id: storeId,
          name: form.name,
          price: Number(form.price),
          stock: Number(form.stock),
          image_url: imageUrl
        };
        const fallback = await supabase
          .from("products")
          .insert(fallbackPayload)
          .select("*")
          .single();
        data = fallback.data;
        insertError = fallback.error;
        if (!fallback.error) {
          setSuccess("Product created. SEO fields require DB migration in Supabase schema.sql.");
        }
      }

      if (insertError) {
        throw new Error(insertError.message);
      }

      setProducts((prev) => [data as Product, ...prev]);
      setForm(emptyForm);
      setSuccess("Product created.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add product.");
    }

    setLoading(false);
  };

  const updateProduct = async (product: Product) => {
    setSuccess(null);
    const supabase = createClient();
    let { data, error: updateError } = await supabase
      .from("products")
      .update({
        name: product.name,
        slug: product.slug ? slugify(product.slug) : null,
        meta_title: product.meta_title || null,
        meta_description: product.meta_description || null,
        price: product.price,
        stock: product.stock
      })
      .eq("id", product.id)
      .select("*")
      .single();

    if (updateError && /column .* does not exist/i.test(updateError.message)) {
      const fallback = await supabase
        .from("products")
        .update({ name: product.name, price: product.price, stock: product.stock })
        .eq("id", product.id)
        .select("*")
        .single();
      data = fallback.data;
      updateError = fallback.error;
      if (!fallback.error) {
        setSuccess("Product updated. SEO fields require DB migration in Supabase schema.sql.");
      }
    }

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setProducts((prev) => prev.map((p) => (p.id === product.id ? (data as Product) : p)));
    setSuccess("Product updated.");
  };

  const deleteProduct = async (productId: string) => {
    const supabase = createClient();
    const { error: deleteError } = await supabase.from("products").delete().eq("id", productId);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  return (
    <Stack spacing={3}>
      <Card sx={{ borderRadius: 4 }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Chip label="Create" color="primary" variant="outlined" sx={{ mb: 1.5 }} />
          <Typography variant="h5">Add Product</Typography>
          <Box component="form" onSubmit={addProduct} sx={{ mt: 2, display: "grid", gap: 2 }}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
              <TextField
                select
                label="Category"
                value={aiCategory}
                onChange={(e) => setAiCategory(e.target.value)}
                sx={{ minWidth: { md: 180 } }}
              >
                {categoryOptions.map((option) => (
                  <MenuItem key={option} value={option}>{option}</MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Tone"
                value={aiTone}
                onChange={(e) => setAiTone(e.target.value as AiTone)}
                sx={{ minWidth: { md: 180 } }}
              >
                <MenuItem value="premium">Premium</MenuItem>
                <MenuItem value="friendly">Friendly</MenuItem>
                <MenuItem value="technical">Technical</MenuItem>
              </TextField>
              <Button
                type="button"
                variant="outlined"
                startIcon={<AutoFixHighRoundedIcon />}
                onClick={() => {
                  if (!form.name.trim()) {
                    setError("Enter product name first to generate AI copy.");
                    return;
                  }
                  setError(null);
                  setAiDraft(generateAiDraft({
                    name: form.name,
                    category: aiCategory,
                    tone: aiTone,
                    price: form.price ? Number(form.price) : null
                  }));
                }}
              >
                Generate with AI
              </Button>
            </Stack>

            <TextField label="Name" required value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} />
            <TextField label="Product Slug" value={form.slug} onChange={(e) => setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))} />
            <TextField label="Meta Title" value={form.meta_title} onChange={(e) => setForm((prev) => ({ ...prev, meta_title: e.target.value }))} />
            <TextField label="Meta Description" multiline minRows={2} value={form.meta_description} onChange={(e) => setForm((prev) => ({ ...prev, meta_description: e.target.value }))} />
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <TextField label="Price (INR)" type="number" inputProps={{ min: 0, step: 0.01 }} required value={form.price} onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))} />
              <TextField label="Stock" type="number" inputProps={{ min: 0, step: 1 }} required value={form.stock} onChange={(e) => setForm((prev) => ({ ...prev, stock: e.target.value }))} />
            </Box>
            <TextField
              type="file"
              required
              inputProps={{ accept: "image/*" }}
              onChange={(e) => setForm((prev) => ({ ...prev, image_file: (e.target as HTMLInputElement).files?.[0] ?? null }))}
            />

            {aiDraft ? (
              <Card variant="outlined" sx={{ borderRadius: 3 }}>
                <CardContent sx={{ display: "grid", gap: 1.2 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                    <Typography variant="subtitle1" fontWeight={800}>AI Content Draft</Typography>
                    <Chip size="small" label={`${aiTone} tone`} color="secondary" />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">{aiDraft.shortDescription}</Typography>
                  <Divider />
                  <Box>
                    {aiDraft.highlights.map((item) => (
                      <Typography key={item} variant="body2" color="text.secondary">- {item}</Typography>
                    ))}
                  </Box>
                  <Typography variant="caption" color="text.secondary">Meta Title: {aiDraft.metaTitle}</Typography>
                  <Typography variant="caption" color="text.secondary">Meta Description: {aiDraft.metaDescription}</Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Button
                      type="button"
                      variant="contained"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          meta_title: aiDraft.metaTitle,
                          meta_description: aiDraft.metaDescription
                        }))
                      }
                    >
                      Apply to SEO Fields
                    </Button>
                    <Button
                      type="button"
                      variant="outlined"
                      onClick={() =>
                        setAiDraft(
                          generateAiDraft({
                            name: form.name,
                            category: aiCategory,
                            tone: aiTone,
                            price: form.price ? Number(form.price) : null
                          })
                        )
                      }
                    >
                      Regenerate
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            ) : null}

            {error ? <Alert severity="error">{error}</Alert> : null}
            {success ? <Alert severity="success">{success}</Alert> : null}

            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{ width: { xs: "100%", sm: "fit-content" } }}
              startIcon={<AddCircleRoundedIcon />}
            >
              {loading ? "Saving..." : "Create Product"}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {products.length === 0 ? (
        <Card sx={{ borderRadius: 4 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography color="text.secondary">No products yet. Add your first product above.</Typography>
          </CardContent>
        </Card>
      ) : null}

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
        {paginatedProducts.map((product) => (
          <Card key={product.id} sx={{ borderRadius: 4, height: "100%" }}>
            <CardContent sx={{ p: 2.5, height: "100%" }}>
              <Stack direction="row" spacing={2} sx={{ height: "100%" }}>
                <Box sx={{ width: 88, height: 88, position: "relative", borderRadius: 2, overflow: "hidden", bgcolor: "grey.100", flexShrink: 0 }}>
                  {product.image_url ? <Image src={product.image_url} alt={product.name} fill style={{ objectFit: "cover" }} sizes="88px" /> : null}
                </Box>
                <Stack spacing={1} sx={{ flex: 1 }}>
                  <TextField size="small" label="Name" value={product.name} onChange={(e) => setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, name: e.target.value } : p)))} />
                  <TextField
                    size="small"
                    label="Slug"
                    value={product.slug ?? ""}
                    onChange={(e) => setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, slug: slugify(e.target.value) } : p)))}
                  />
                  <TextField
                    size="small"
                    label="Meta Title"
                    value={product.meta_title ?? ""}
                    onChange={(e) => setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, meta_title: e.target.value } : p)))}
                  />
                  <TextField
                    size="small"
                    multiline
                    minRows={2}
                    label="Meta Description"
                    value={product.meta_description ?? ""}
                    onChange={(e) => setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, meta_description: e.target.value } : p)))}
                  />
                  <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
                    <TextField
                      size="small"
                      label="Price"
                      type="number"
                      inputProps={{ min: 0, step: 0.01 }}
                      value={product.price}
                      onChange={(e) => setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, price: Number(e.target.value) } : p)))}
                    />
                    <TextField
                      size="small"
                      label="Stock"
                      type="number"
                      inputProps={{ min: 0, step: 1 }}
                      value={product.stock}
                      onChange={(e) => setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, stock: Number(e.target.value) } : p)))}
                    />
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {formatINR(product.price)} | Stock: {product.stock}
                  </Typography>
                  <Box sx={{ flex: 1 }} />
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Button variant="contained" onClick={() => setPendingSaveProduct(product)} startIcon={<SaveRoundedIcon />}>
                      Save
                    </Button>
                    <Button color="error" variant="outlined" onClick={() => deleteProduct(product.id)} startIcon={<DeleteOutlineRoundedIcon />}>
                      Delete
                    </Button>
                  </Stack>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>

      {products.length > pageSize ? (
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

      <Dialog open={Boolean(pendingSaveProduct)} onClose={() => setPendingSaveProduct(null)}>
        <DialogTitle>Confirm Save</DialogTitle>
        <DialogContent>
          <Typography variant="body2">Save changes to this product?</Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => setPendingSaveProduct(null)}>Cancel</Button>
          <Button
            variant="contained"
            startIcon={<SaveRoundedIcon />}
            onClick={async () => {
              if (!pendingSaveProduct) return;
              await updateProduct(pendingSaveProduct);
              setPendingSaveProduct(null);
            }}
          >
            Confirm Save
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
