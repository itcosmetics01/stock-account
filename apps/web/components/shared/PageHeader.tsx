import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface IPageHeaderProps {
  title: string;
  description?: ReactNode;
  /** A button or link on the right, e.g. "+ Expense". */
  action?: ReactNode;
  className?: string;
}

/** The title row at the top of every screen. */
export default function PageHeader({ title, description, action, className }: IPageHeaderProps) {
  return (
    <header className={cn("mb-5 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight text-balance">{title}</h1>
        {description ? <p className="mt-1 text-base text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
