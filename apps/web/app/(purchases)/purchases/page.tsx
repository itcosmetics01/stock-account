import type { Metadata } from "next";
import PurchasesScreen from "../_components/PurchasesScreen";

export const metadata: Metadata = { title: "Purchases" };

export default function PurchasesPage() {
  return <PurchasesScreen />;
}
