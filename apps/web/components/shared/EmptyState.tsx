import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

interface IEmptyStateProps {
  icon: LucideIcon;
  title: string;
  /** What to do next: "Tap Add stock to record what you bought." */
  description: ReactNode;
  /** The button that does it. */
  action?: ReactNode;
}

/** Shown instead of an empty list. Always says what to do next. */
export default function EmptyState({ icon: Icon, title, description, action }: IEmptyStateProps) {
  return (
    <Empty className="border border-dashed py-10">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-12 rounded-xl">
          <Icon aria-hidden className="size-6" />
        </EmptyMedia>
        <EmptyTitle className="text-lg font-semibold">{title}</EmptyTitle>
        <EmptyDescription className="text-base">{description}</EmptyDescription>
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  );
}
