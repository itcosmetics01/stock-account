import { Router } from "express";
import { apiLimiter } from "../middlewares/rateLimiters.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { AuthRoutes } from "../modules/auth/auth.route.js";
import { ExpenseRoutes } from "../modules/expense/expense.route.js";
import { ExportRoutes } from "../modules/export/export.route.js";
import { HealthRoutes } from "../modules/health/health.route.js";
import { ProductRoutes } from "../modules/product/product.route.js";
import { PurchaseRoutes } from "../modules/purchase/purchase.route.js";
import { SaleRoutes } from "../modules/sale/sale.route.js";
import { SettingsRoutes } from "../modules/settings/settings.route.js";
import { ShipmentRoutes } from "../modules/shipment/shipment.route.js";
import { StockRoutes } from "../modules/stock/stock.route.js";
import { SummaryRoutes } from "../modules/summary/summary.route.js";
import { UserRoutes } from "../modules/user/user.route.js";

const router = Router();

/* Public routes. */
router.use("/health", HealthRoutes);
router.use("/auth", AuthRoutes);

/* Everything below needs a signed-in user. */
router.use(requireAuth, apiLimiter);

const protectedRoutes = [
  { path: "/settings", route: SettingsRoutes },
  { path: "/users", route: UserRoutes },
  { path: "/products", route: ProductRoutes },
  { path: "/shipments", route: ShipmentRoutes },
  { path: "/purchases", route: PurchaseRoutes },
  { path: "/sales", route: SaleRoutes },
  { path: "/stock", route: StockRoutes },
  { path: "/expenses", route: ExpenseRoutes },
  { path: "/summary", route: SummaryRoutes },
  { path: "/export.xlsx", route: ExportRoutes },
];

for (const { path, route } of protectedRoutes) router.use(path, route);

/** Every module's routes, mounted by app.ts under /api. */
export const apiRouter = router;
