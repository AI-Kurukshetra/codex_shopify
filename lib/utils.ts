export const formatINR = (amount: number) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount || 0);
};

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

export type CouponCode = "SAVE10" | "FLAT200" | "WELCOME15";

type CouponResult = {
  isValid: boolean;
  normalizedCode: string;
  message: string | null;
  discount: number;
};

export function getCheckoutDraftKey(storeId: string) {
  return `checkout-draft-${storeId}`;
}

export function applyCoupon(subtotal: number, codeInput?: string | null): CouponResult {
  const normalizedCode = (codeInput || "").trim().toUpperCase();
  if (!normalizedCode) {
    return { isValid: false, normalizedCode: "", message: null, discount: 0 };
  }

  if (normalizedCode === "SAVE10") {
    return {
      isValid: true,
      normalizedCode,
      message: "10% off applied.",
      discount: Number((subtotal * 0.1).toFixed(2))
    };
  }

  if (normalizedCode === "FLAT200") {
    if (subtotal < 1500) {
      return {
        isValid: false,
        normalizedCode,
        message: "FLAT200 requires minimum order of Rs 1,500.",
        discount: 0
      };
    }
    return {
      isValid: true,
      normalizedCode,
      message: "Rs 200 off applied.",
      discount: 200
    };
  }

  if (normalizedCode === "WELCOME15") {
    if (subtotal < 999) {
      return {
        isValid: false,
        normalizedCode,
        message: "WELCOME15 requires minimum order of Rs 999.",
        discount: 0
      };
    }
    const discount = Number(Math.min(subtotal * 0.15, 300).toFixed(2));
    return {
      isValid: true,
      normalizedCode,
      message: "15% off (up to Rs 300) applied.",
      discount
    };
  }

  return {
    isValid: false,
    normalizedCode,
    message: "Invalid coupon code.",
    discount: 0
  };
}
