import AppShell from "@/components/shared/AppShell";

export default function StockLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
