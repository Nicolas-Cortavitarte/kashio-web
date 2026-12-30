import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackOrderView } from "@/features/storefront/components/track-order-view";

export const metadata: Metadata = {
  title: "Seguir pedido",
};

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8">
          <div className="h-40 animate-pulse border border-border bg-surface" />
        </div>
      }
    >
      <TrackOrderView />
    </Suspense>
  );
}
