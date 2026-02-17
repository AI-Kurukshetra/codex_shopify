import "./globals.css";
import type { Metadata } from "next";
import { ReactNode } from "react";
import { CartProvider } from "@/components/store/cart-context";
import { MuiThemeProvider } from "@/components/mui-theme-provider";
import { AppShell } from "@/components/app-shell";
import { EmotionCacheProvider } from "@/components/emotion-cache-provider";

export const metadata: Metadata = {
  title: "Ecommerce Store Builder",
  description: "Material UI ecommerce store builder with products, payments, and shipping"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <EmotionCacheProvider>
          <MuiThemeProvider>
            <CartProvider>
              <AppShell>{children}</AppShell>
            </CartProvider>
          </MuiThemeProvider>
        </EmotionCacheProvider>
      </body>
    </html>
  );
}
