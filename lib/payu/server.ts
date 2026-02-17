import crypto from "node:crypto";

type PayuPaymentPayload = {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  phone: string;
  surl: string;
  furl: string;
  udf1: string;
  udf2: string;
  udf3: string;
  udf4: string;
  udf5: string;
  hash: string;
};

export function getPayuConfig() {
  const key = process.env.PAYU_MERCHANT_KEY;
  const salt = process.env.PAYU_MERCHANT_SALT;
  const env = process.env.PAYU_ENV === "prod" ? "prod" : "test";

  if (!key || !salt) {
    throw new Error("Missing PAYU_MERCHANT_KEY or PAYU_MERCHANT_SALT.");
  }

  return {
    key,
    salt,
    env,
    paymentUrl: env === "prod" ? "https://secure.payu.in/_payment" : "https://test.payu.in/_payment"
  };
}

function sha512(value: string) {
  return crypto.createHash("sha512").update(value).digest("hex");
}

export function createPayuRequestHash(params: {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
  salt: string;
}) {
  const hashString = [
    params.key,
    params.txnid,
    params.amount,
    params.productinfo,
    params.firstname,
    params.email,
    params.udf1 || "",
    params.udf2 || "",
    params.udf3 || "",
    params.udf4 || "",
    params.udf5 || "",
    "",
    "",
    "",
    "",
    "",
    params.salt
  ].join("|");

  return sha512(hashString);
}

export function createPayuPaymentPayload(params: {
  key: string;
  salt: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  phone: string;
  surl: string;
  furl: string;
  udf1: string;
  udf2: string;
  udf3?: string;
}) {
  const payload: PayuPaymentPayload = {
    key: params.key,
    txnid: params.txnid,
    amount: params.amount,
    productinfo: params.productinfo,
    firstname: params.firstname,
    email: params.email,
    phone: params.phone,
    surl: params.surl,
    furl: params.furl,
    udf1: params.udf1,
    udf2: params.udf2,
    udf3: params.udf3 || "",
    udf4: "",
    udf5: "",
    hash: ""
  };

  payload.hash = createPayuRequestHash({
    key: payload.key,
    txnid: payload.txnid,
    amount: payload.amount,
    productinfo: payload.productinfo,
    firstname: payload.firstname,
    email: payload.email,
    udf1: payload.udf1,
    udf2: payload.udf2,
    udf3: payload.udf3,
    udf4: payload.udf4,
    udf5: payload.udf5,
    salt: params.salt
  });

  return payload;
}

export function verifyPayuResponseHash(params: {
  salt: string;
  key: string;
  status: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
  splitInfo?: string;
  additionalCharges?: string;
  hash: string;
}) {
  const core = [
    params.salt,
    params.status,
    params.splitInfo || "",
    "",
    "",
    "",
    "",
    "",
    "",
    params.udf5 || "",
    params.udf4 || "",
    params.udf3 || "",
    params.udf2 || "",
    params.udf1 || "",
    params.email,
    params.firstname,
    params.productinfo,
    params.amount,
    params.txnid,
    params.key
  ].join("|");

  const hashString = params.additionalCharges ? `${params.additionalCharges}|${core}` : core;
  return sha512(hashString) === params.hash;
}
