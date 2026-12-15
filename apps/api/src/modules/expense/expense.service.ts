import { type ICursorMeta, toMinorUnits } from "@stock-sales/shared";
import { AppError } from "../../errors/AppError.js";
import type { Expense } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import {
  dateRangeFilter,
  decimalToNumberOrNull,
  searchTerm,
  toDbDate,
} from "../../utils/dbValues.js";
import { cursorArgs, toPage } from "../../utils/pagination.js";
import { SettingsService } from "../settings/settings.service.js";
import type {
  ICreateExpenseInput,
  IDeletedView,
  IExpenseListQuery,
  IExpenseView,
  IUpdateExpenseInput,
} from "./expense.interface.js";
import { toExpenseView } from "./expense.mapper.js";

const findOwnedOrThrow = async (
  businessId: string,
  id: string,
  { includeDeleted = false } = {},
): Promise<Expense> => {
  const expense = await prisma.expense.findFirst({
    where: { id, businessId, ...(!includeDeleted && { deletedAt: null }) },
  });
  if (!expense) throw AppError.notFound("Expense");
  return expense;
};

/* --------------------------------- queries --------------------------------- */

const list = async (
  businessId: string,
  query: IExpenseListQuery,
): Promise<{ items: IExpenseView[]; meta: ICursorMeta }> => {
  const q = searchTerm(query.q);
  const rows = await prisma.expense.findMany({
    where: {
      businessId,
      deletedAt: null,
      spentOn: dateRangeFilter(query),
      ...(query.type && { type: query.type }),
      ...(q !== undefined && { notes: { contains: q, mode: "insensitive" } }),
    },
    orderBy: [{ spentOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    ...cursorArgs(query),
  });
  const page = toPage(rows, query.limit);
  return { items: page.rows.map(toExpenseView), meta: page.meta };
};

const getById = async (businessId: string, id: string): Promise<IExpenseView> =>
  toExpenseView(await findOwnedOrThrow(businessId, id));

/* --------------------------------- commands -------------------------------- */

/** EUR expenses keep their own rate (default: the business's current rate). BDT ones have none. */
const create = async (businessId: string, input: ICreateExpenseInput): Promise<IExpenseView> => {
  const eurToBdt =
    input.currency === "EUR"
      ? (input.eurToBdt ?? (await SettingsService.getDefaultRate(prisma, businessId)))
      : null;

  const expense = await prisma.expense.create({
    data: {
      businessId,
      type: input.type,
      amountMinor: toMinorUnits(input.amount),
      currency: input.currency,
      eurToBdt,
      spentOn: toDbDate(input.spentOn),
      notes: input.notes ?? null,
    },
  });
  return toExpenseView(expense);
};

const update = async (
  businessId: string,
  id: string,
  input: IUpdateExpenseInput,
): Promise<IExpenseView> => {
  const existing = await findOwnedOrThrow(businessId, id);
  const currency = input.currency ?? existing.currency;

  // Keep the rate consistent with the currency: none for BDT, always one for EUR.
  let eurToBdt: number | null | undefined;
  if (currency === "BDT") eurToBdt = null;
  else if (input.eurToBdt !== undefined) eurToBdt = input.eurToBdt;
  else if (decimalToNumberOrNull(existing.eurToBdt) === null) {
    eurToBdt = await SettingsService.getDefaultRate(prisma, businessId);
  }

  const expense = await prisma.expense.update({
    where: { id, businessId },
    data: {
      type: input.type,
      amountMinor: input.amount === undefined ? undefined : toMinorUnits(input.amount),
      currency: input.currency,
      eurToBdt,
      spentOn: input.spentOn === undefined ? undefined : toDbDate(input.spentOn),
      notes: input.notes,
    },
  });
  return toExpenseView(expense);
};

const remove = async (businessId: string, id: string): Promise<IDeletedView> => {
  await findOwnedOrThrow(businessId, id);
  const deletedAt = new Date();
  await prisma.expense.update({ where: { id, businessId }, data: { deletedAt } });
  return { id, deletedAt: deletedAt.toISOString() };
};

const restore = async (businessId: string, id: string): Promise<IExpenseView> => {
  const expense = await findOwnedOrThrow(businessId, id, { includeDeleted: true });
  if (!expense.deletedAt) return toExpenseView(expense);
  return toExpenseView(
    await prisma.expense.update({ where: { id, businessId }, data: { deletedAt: null } }),
  );
};

export const ExpenseService = { list, getById, create, update, remove, restore };
