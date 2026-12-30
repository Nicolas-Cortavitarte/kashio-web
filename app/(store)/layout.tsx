import { Suspense, type ReactNode } from "react";
import { CartDrawer } from "@/components/storefront/cart-drawer";
import { StorefrontFooter } from "@/components/storefront/storefront-footer";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { CartProvider } from "@/features/storefront/cart-provider";

export default function StorefrontLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Suspense
          fallback={
            <header className="h-16 border-b border-border bg-background" />
          }
        >
          <StorefrontHeader />
        </Suspense>
        <main className="flex-1">{children}</main>
        <StorefrontFooter />
        <CartDrawer />
      </div>
    </CartProvider>
  );
}
