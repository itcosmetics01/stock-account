"use client";

import { ReceiptIcon } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import ListSkeleton from "@/components/shared/ListSkeleton";
import LoadMoreButton from "@/components/shared/LoadMoreButton";
import PageHeader from "@/components/shared/PageHeader";
import QueryError from "@/components/shared/QueryError";
import { Button } from "@/components/ui/button";
import { useSheet } from "@/hooks/useSheet";
import { useExpenses } from "../_actions/getExpenses";
import ExpenseRow from "./ExpenseRow";

/** Running costs (ads, packaging, local delivery), newest first. They come off net profit. */
export default function ExpensesScreen() {
  const { openSheet } = useSheet();
  const expensesQuery = useExpenses();
  const expenses = expensesQuery.data?.pages.flatMap((page) => page.data) ?? [];

  const renderList = () => {
    if (expensesQuery.isPending) return <ListSkeleton />;
    if (expensesQuery.isError) {
      return (
        <QueryError error={expensesQuery.error} onRetry={() => void expensesQuery.refetch()} />
      );
    }
    if (expenses.length === 0) {
      return (
        <EmptyState
          icon={ReceiptIcon}
          title="No expenses yet"
          description="Add Facebook ads, packaging or local delivery costs so net profit is right."
          action={
            <Button size="lg" onClick={() => openSheet({ kind: "expense" })}>
              + Expense
            </Button>
          }
        />
      );
    }
    return (
      <>
        <ul className="flex flex-col gap-2">
          {expenses.map((expense) => (
            <li key={expense.id}>
              <ExpenseRow
                expense={expense}
                onEdit={() => openSheet({ kind: "expense", expense })}
              />
            </li>
          ))}
        </ul>
        <LoadMoreButton
          hasNextPage={expensesQuery.hasNextPage}
          isFetchingNextPage={expensesQuery.isFetchingNextPage}
          fetchNextPage={expensesQuery.fetchNextPage}
        />
      </>
    );
  };

  return (
    <>
      <PageHeader
        title="Expenses"
        action={<Button onClick={() => openSheet({ kind: "expense" })}>+ Expense</Button>}
      />
      {renderList()}
    </>
  );
}
