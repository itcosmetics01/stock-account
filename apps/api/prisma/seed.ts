/**
 * Demo data: Example B of the spec (one shipment, three products). It is loaded only with
 * SEED_DEMO=1 and never in production. It signs in as demo@example.com.
 *
 *   SEED_DEMO=1 npm run db:seed -w apps/api
 */
import { prisma } from "../src/lib/prisma.js";
import { hashPassword } from "../src/utils/password.js";
import { isoDateToDate, todayIsoDate } from "@stock-sales/shared";

const DEMO_EMAIL = "demo@example.com";
const RATE = 142;

const main = async () => {
  if (process.env.SEED_DEMO !== "1") {
    console.log("Nothing to seed. Set SEED_DEMO=1 to load the demo shop.");
    return;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to load demo data with NODE_ENV=production.");
  }

  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    console.log(`Demo data is already loaded (sign in as ${DEMO_EMAIL}).`);
    return;
  }

  const password = process.env.SEED_DEMO_PASSWORD ?? "demo-password";
  const today = isoDateToDate(todayIsoDate());

  await prisma.$transaction(async (tx) => {
    const business = await tx.business.create({ data: { name: "Demo shop", eurToBdt: RATE } });
    await tx.user.create({
      data: {
        businessId: business.id,
        email: DEMO_EMAIL,
        name: "Demo owner",
        role: "OWNER",
        passwordHash: await hashPassword(password),
      },
    });

    const shipment = await tx.shipment.create({
      data: {
        businessId: business.id,
        code: "S1",
        sentOn: today,
        method: "LUGGAGE",
        status: "ARRIVED",
        shippingEurCents: 8_500, // €85
        customsBdtPoisha: 300_000, // ৳3,000
        eurToBdt: RATE,
      },
    });

    const items = [
      {
        name: "Dior Sauvage 100 ml",
        category: "Perfume",
        sellBdt: 19_500,
        quantity: 3,
        priceEur: 95,
      },
      { name: "Nutella 750 g", category: "Chocolate", sellBdt: 1_500, quantity: 12, priceEur: 6.5 },
      { name: "Nike Air Max", category: "Shoes", sellBdt: 22_000, quantity: 2, priceEur: 110 },
    ];

    for (const item of items) {
      const product = await tx.product.create({
        data: {
          businessId: business.id,
          name: item.name,
          category: item.category,
          sellPriceBdtPoisha: item.sellBdt * 100,
        },
      });
      await tx.purchase.create({
        data: {
          businessId: business.id,
          productId: product.id,
          shipmentId: shipment.id,
          quantity: item.quantity,
          unitPriceEurCents: Math.round(item.priceEur * 100),
          eurToBdt: RATE,
          shop: "Milano",
          purchasedOn: today,
        },
      });
    }
  });

  console.log(`Demo shop loaded. Sign in as ${DEMO_EMAIL} / ${password}`);
};

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
