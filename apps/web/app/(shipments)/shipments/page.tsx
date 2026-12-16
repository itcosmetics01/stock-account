import type { Metadata } from "next";
import ShipmentsScreen from "../_components/ShipmentsScreen";

export const metadata: Metadata = { title: "Shipments" };

export default function ShipmentsPage() {
  return <ShipmentsScreen />;
}
