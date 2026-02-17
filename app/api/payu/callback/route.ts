import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPayuConfig, verifyPayuResponseHash } from "@/lib/payu/server";

function getBaseUrl(request: Request) {
  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envSiteUrl) {
    return envSiteUrl;
  }

  const requestUrl = new URL(request.url);
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (forwardedHost) {
    return `${forwardedProto || requestUrl.protocol.replace(":", "")}://${forwardedHost}`;
  }

  return requestUrl.origin;
}

export async function POST(request: Request) {
  const baseUrl = getBaseUrl(request);
  try {
    const formData = await request.formData();

    const status = String(formData.get("status") || "");
    const hash = String(formData.get("hash") || "");
    const key = String(formData.get("key") || "");
    const txnid = String(formData.get("txnid") || "");
    const amount = String(formData.get("amount") || "");
    const productinfo = String(formData.get("productinfo") || "");
    const firstname = String(formData.get("firstname") || "");
    const email = String(formData.get("email") || "");
    const udf1 = String(formData.get("udf1") || "");
    const udf2 = String(formData.get("udf2") || "");
    const udf3 = String(formData.get("udf3") || "");
    const udf4 = String(formData.get("udf4") || "");
    const udf5 = String(formData.get("udf5") || "");
    const splitInfo = String(formData.get("splitInfo") || "");
    const additionalCharges = String(formData.get("additionalCharges") || "");

    if (!udf1 || !udf2 || !status || !hash || !key || !txnid) {
      return NextResponse.redirect(`${baseUrl}/?payment=invalid`, { status: 302 });
    }

    const { salt } = getPayuConfig();
    const validHash = verifyPayuResponseHash({
      salt,
      key,
      status,
      txnid,
      amount,
      productinfo,
      firstname,
      email,
      udf1,
      udf2,
      udf3,
      udf4,
      udf5,
      splitInfo,
      additionalCharges,
      hash
    });

    const supabase = createAdminClient();

    if (validHash) {
      const nextStatus = status.toLowerCase() === "success" ? "paid" : "failed";
      await supabase
        .from("orders")
        .update({ payment_status: nextStatus })
        .eq("id", udf1)
        .eq("store_id", udf2);
    }

    return NextResponse.redirect(`${baseUrl}/store/${udf2}/success?order=${udf1}`, { status: 302 });
  } catch {
    return NextResponse.redirect(`${baseUrl}/?payment=error`, { status: 302 });
  }
}
