import { resolvePeriodQuery, summarizePeriod } from "@stock-sales/shared";
import { LedgerService } from "../../services/ledger.service.js";
import type { IPeriodQuery, ISummaryView } from "./summary.interface.js";
import { toSummaryView } from "./summary.mapper.js";

/** The dashboard: rule 6 of the costing engine for the requested period. */
const get = async (businessId: string, query: IPeriodQuery): Promise<ISummaryView> => {
  const { period, preset } = resolvePeriodQuery(query);
  const ledger = await LedgerService.load(businessId);
  return toSummaryView(summarizePeriod(ledger.input, period, ledger.computed), period, preset);
};

export const SummaryService = { get };
