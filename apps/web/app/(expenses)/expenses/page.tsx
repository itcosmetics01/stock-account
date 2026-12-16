import type { Metadata } from "next";
import ExpensesScreen from "../_components/ExpensesScreen";

export const metadata: Metadata = { title: "Expenses" };

export default function ExpensesPage() {
  return <ExpensesScreen />;
}
