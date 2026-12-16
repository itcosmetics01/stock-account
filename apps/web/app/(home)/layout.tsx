import AppShell from "@/components/shared/AppShell";

export default function HomeLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
