"use client";

import dynamic from "next/dynamic";
import type { Product } from "../data/products";

const ProductTryOnModal = dynamic(() => import("./ProductTryOnModal"), {
  ssr: false,
});

const LiveVideoConsultationModal = dynamic(
  () => import("./LiveVideoConsultationModal"),
  { ssr: false }
);

type ProductPageModalsProps = {
  product: Product;
  allProducts: Product[];
  currency: string;
  currencySymbol: string;
  cliveWaitingMinutes: number;
};

export default function ProductPageModals({
  product,
  allProducts,
  currency,
  currencySymbol,
  cliveWaitingMinutes,
}: ProductPageModalsProps) {
  return (
    <>
      <ProductTryOnModal
        product={product}
        catalog={allProducts}
        hideTrigger={true}
      />
      <LiveVideoConsultationModal
        productId={product.id}
        productTitle={product.name}
        productPrice={product.price}
        productImage={product.images?.[0]}
        cLiveEnabled={true}
        currency={currency}
        currencySymbol={currencySymbol}
        waitingMinutes={cliveWaitingMinutes}
        hideTrigger={true}
      />
    </>
  );
}
