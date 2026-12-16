import type { Metadata } from "next";
import ProductScreen from "../../_components/product/ProductScreen";

export const metadata: Metadata = { title: "Product" };

export default async function ProductPage({ params }: PageProps<"/stock/[id]">) {
  const { id } = await params;
  return <ProductScreen productId={id} />;
}
