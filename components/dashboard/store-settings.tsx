"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Alert, Button, Card, CardContent, Chip, Stack, TextField, Typography } from "@mui/material";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import { createClient } from "@/lib/supabase/client";
import { Store } from "@/lib/types";
import { slugify } from "@/lib/utils";

type Props = {
  store: Store | null;
  userId: string;
};

export function StoreSettings({ store, userId }: Props) {
  const [name, setName] = useState(store?.name ?? "");
  const [description, setDescription] = useState(store?.description ?? "");
  const [slug, setSlug] = useState(store?.slug ?? "");
  const [metaTitle, setMetaTitle] = useState(store?.meta_title ?? "");
  const [metaDescription, setMetaDescription] = useState(store?.meta_description ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const supabase = createClient();
    const payload: Record<string, string | null> = {
      name,
      description: description || null,
      slug: slug ? slugify(slug) : null,
      meta_title: metaTitle || null,
      meta_description: metaDescription || null
    };

    let response;
    if (store) {
      response = await supabase.from("stores").update(payload).eq("id", store.id);
    } else {
      response = await supabase.from("stores").insert({ ...payload, owner_id: userId });
    }

    if (response.error && /column .* does not exist/i.test(response.error.message)) {
      const fallbackPayload = {
        name,
        description: description || null
      };
      const fallbackResponse = store
        ? await supabase.from("stores").update(fallbackPayload).eq("id", store.id)
        : await supabase.from("stores").insert({ ...fallbackPayload, owner_id: userId });

      if (fallbackResponse.error) {
        setError(fallbackResponse.error.message);
      } else {
        setSuccess("Store saved. SEO fields require DB migration in Supabase schema.sql.");
        window.location.reload();
      }
      setLoading(false);
      return;
    }

    if (response.error) {
      setError(response.error.message);
    } else {
      setSuccess(store ? "Store updated." : "Store created.");
      window.location.reload();
    }

    setLoading(false);
  };

  return (
    <Card sx={{ borderRadius: 4 }}>
      <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
        <Chip label="Profile" color="primary" variant="outlined" sx={{ mb: 1.5 }} />
        <Typography variant="h5">Store Settings</Typography>
        <Typography color="text.secondary" sx={{ mt: 1.25 }}>
          One store per account. Manage store profile and public URL.
        </Typography>

        <form onSubmit={onSubmit}>
          <Stack spacing={2} sx={{ mt: 3 }}>
            <TextField label="Store Name" required value={name} onChange={(e) => setName(e.target.value)} />
            <TextField label="Description" multiline minRows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            <TextField label="Store Slug" helperText="Used for SEO-friendly URLs and indexing." value={slug} onChange={(e) => setSlug(slugify(e.target.value))} />
            <TextField label="Meta Title" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} />
            <TextField label="Meta Description" multiline minRows={2} value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} />

            {error ? <Alert severity="error">{error}</Alert> : null}
            {success ? <Alert severity="success">{success}</Alert> : null}

            <Button type="submit" variant="contained" disabled={loading} sx={{ width: { xs: "100%", sm: "fit-content" } }} startIcon={<SaveRoundedIcon />}>
              {loading ? "Saving..." : store ? "Update Store" : "Create Store"}
            </Button>
          </Stack>
        </form>

        {store ? (
          <Typography sx={{ mt: 3 }}>
            Public URL:{" "}
            <Link href={`/store/${store.id}`} target="_blank" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              /store/{store.id} <OpenInNewRoundedIcon fontSize="inherit" />
            </Link>
          </Typography>
        ) : null}
      </CardContent>
    </Card>
  );
}
