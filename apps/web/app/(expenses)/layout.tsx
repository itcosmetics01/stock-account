import AppShell from "@/components/shared/AppShell";

export default function ExpensesLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
