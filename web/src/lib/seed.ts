import { prisma } from "./prisma";
import { hashPassword } from "./password";

let seedPromise: Promise<void> | null = null;

/**
 * Ensures the database has default admin credentials, store settings, and starter
 * categories/products/customers/sales on first launch. Safe to call repeatedly.
 */
export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeedInternal().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

async function runSeedInternal(): Promise<void> {
  // 1. Ensure default admin exists (admin / admin123) safely under concurrent cold starts
  const adminCount = await prisma.admin.count();
  if (adminCount === 0) {
    await prisma.admin.upsert({
      where: { username: "admin" },
      update: {},
      create: {
        username: "admin",
        passwordHash: hashPassword("admin123"),
        fullName: "Store Administrator",
        email: "admin@nexamart.local",
        role: "ADMIN",
      },
    });
  }

  // 2. Ensure store settings singleton exists
  await prisma.storeSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      storeName: "NexaMart Retail & Inventory",
      tagline: "Quality Goods & Smart Billing",
      address: "12 MG Road, Tech Park Market, Bengaluru - 560001",
      phone: "+91 98765 43210",
      email: "billing@nexamart.local",
      taxId: "29ABCDE1234F1Z5",
      defaultTaxRate: 5,
      currencySymbol: "₹",
    },
  });

  // 3. Seed starter catalog only if both categories and products are empty
  const [catCount, prodCount] = await Promise.all([
    prisma.category.count(),
    prisma.product.count(),
  ]);
  if (catCount > 0 || prodCount > 0) return;

  const groceries = await prisma.category.create({
    data: { name: "Groceries", description: "Rice, grains, pulses, cooking oils & daily essentials" },
  });
  const beverages = await prisma.category.create({
    data: { name: "Beverages", description: "Tea, coffee, juices & bottled drinks" },
  });
  const dairy = await prisma.category.create({
    data: { name: "Dairy & Bakery", description: "Milk, butter, bread & biscuits" },
  });
  const stationery = await prisma.category.create({
    data: { name: "Stationery", description: "Notebooks, pens, folders & office supplies" },
  });
  const personalCare = await prisma.category.create({
    data: { name: "Personal Care", description: "Soaps, shampoos & hygiene essentials" },
  });
  const snacks = await prisma.category.create({
    data: { name: "Snacks", description: "Chips, namkeen & confectioneries" },
  });

  const p1 = await prisma.product.create({
    data: {
      productCode: "PRD-1001",
      name: "Basmati Rice (5 kg)",
      categoryId: groceries.id,
      description: "Premium aged long-grain basmati rice pack",
      purchasePrice: 420,
      sellingPrice: 520,
      availableQuantity: 38,
      minimumStockLevel: 10,
    },
  });
  const p2 = await prisma.product.create({
    data: {
      productCode: "PRD-1002",
      name: "Sunflower Cooking Oil (1 L)",
      categoryId: groceries.id,
      description: "Refined light sunflower oil pouch",
      purchasePrice: 118,
      sellingPrice: 145,
      availableQuantity: 45,
      minimumStockLevel: 12,
    },
  });
  await prisma.product.create({
    data: {
      productCode: "PRD-1003",
      name: "Toor Dal Premium (1 kg)",
      categoryId: groceries.id,
      description: "Unpolished yellow pigeon peas",
      purchasePrice: 135,
      sellingPrice: 168,
      availableQuantity: 8,
      minimumStockLevel: 10, // Low stock
    },
  });
  const p4 = await prisma.product.create({
    data: {
      productCode: "PRD-1004",
      name: "Classic Filter Coffee (250 g)",
      categoryId: beverages.id,
      description: "Rich roasted coffee powder blend",
      purchasePrice: 160,
      sellingPrice: 210,
      availableQuantity: 26,
      minimumStockLevel: 8,
    },
  });
  const p5 = await prisma.product.create({
    data: {
      productCode: "PRD-1005",
      name: "Assam Gold Tea (500 g)",
      categoryId: beverages.id,
      description: "Strong CTC Assam tea leaves",
      purchasePrice: 190,
      sellingPrice: 245,
      availableQuantity: 22,
      minimumStockLevel: 8,
    },
  });
  const p6 = await prisma.product.create({
    data: {
      productCode: "PRD-1006",
      name: "Fresh Cream Butter (500 g)",
      categoryId: dairy.id,
      description: "Pasteurized salted table butter",
      purchasePrice: 225,
      sellingPrice: 275,
      availableQuantity: 5,
      minimumStockLevel: 10, // Low stock
    },
  });
  const p7 = await prisma.product.create({
    data: {
      productCode: "PRD-1007",
      name: "Whole Wheat Bread",
      categoryId: dairy.id,
      description: "400g sliced brown whole wheat loaf",
      purchasePrice: 35,
      sellingPrice: 48,
      availableQuantity: 18,
      minimumStockLevel: 6,
    },
  });
  const p8 = await prisma.product.create({
    data: {
      productCode: "PRD-1008",
      name: "Classmate A4 Notebook (240p)",
      categoryId: stationery.id,
      description: "Single-ruled spiral bound A4 register",
      purchasePrice: 58,
      sellingPrice: 85,
      availableQuantity: 64,
      minimumStockLevel: 15,
    },
  });
  await prisma.product.create({
    data: {
      productCode: "PRD-1009",
      name: "Gel Pen Value Pack (10 pcs)",
      categoryId: stationery.id,
      description: "Smooth blue ink 0.5mm gel pens",
      purchasePrice: 65,
      sellingPrice: 100,
      availableQuantity: 0,
      minimumStockLevel: 10, // Out of stock
    },
  });
  const p10 = await prisma.product.create({
    data: {
      productCode: "PRD-1010",
      name: "Herbal Bath Soap (Pack of 4)",
      categoryId: personalCare.id,
      description: "Natural aloe and neem moisturizing soap",
      purchasePrice: 110,
      sellingPrice: 150,
      availableQuantity: 30,
      minimumStockLevel: 10,
    },
  });
  const p11 = await prisma.product.create({
    data: {
      productCode: "PRD-1011",
      name: "Salted Potato Chips (90 g)",
      categoryId: snacks.id,
      description: "Crispy classic salted wafer pack",
      purchasePrice: 22,
      sellingPrice: 35,
      availableQuantity: 52,
      minimumStockLevel: 15,
    },
  });
  const p12 = await prisma.product.create({
    data: {
      productCode: "PRD-1012",
      name: "Roasted Almonds Jar (250 g)",
      categoryId: snacks.id,
      description: "Lightly salted California almonds",
      purchasePrice: 240,
      sellingPrice: 320,
      availableQuantity: 6,
      minimumStockLevel: 8, // Low stock
    },
  });

  const c1 = await prisma.customer.create({
    data: {
      customerCode: "CUST-1001",
      fullName: "Aarav Sharma",
      phoneNumber: "9845012345",
      email: "aarav.sharma@example.com",
      address: "42 Indiranagar 2nd Stage, Bengaluru",
    },
  });
  const c2 = await prisma.customer.create({
    data: {
      customerCode: "CUST-1002",
      fullName: "Priya Nair",
      phoneNumber: "9900123456",
      email: "priya.nair@example.com",
      address: "15 Koramangala 4th Block, Bengaluru",
    },
  });
  const c3 = await prisma.customer.create({
    data: {
      customerCode: "CUST-1003",
      fullName: "Rohan Kulkarni",
      phoneNumber: "9741234567",
      email: "rohan.k@example.com",
      address: "88 Jayanagar East, Bengaluru",
    },
  });
  const c4 = await prisma.customer.create({
    data: {
      customerCode: "CUST-1004",
      fullName: "Meera Iyer",
      phoneNumber: "9611223344",
      email: "meera.iyer@example.com",
      address: "23 Malleswaram 8th Cross, Bengaluru",
    },
  });
  const c5 = await prisma.customer.create({
    data: {
      customerCode: "CUST-1005",
      fullName: "Vikram Desai",
      phoneNumber: "9880998877",
      email: "vikram.desai@example.com",
      address: "7 Whitefield Main Rd, Bengaluru",
    },
  });

  const now = new Date();
  const daysAgo = (days: number, hour = 14) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    d.setHours(hour, 15, 0, 0);
    return d;
  };

  type SeedLine = { product: typeof p1; qty: number };
  const samples: {
    invoice: string;
    customer: typeof c1;
    date: Date;
    method: string;
    lines: SeedLine[];
  }[] = [
    { invoice: "INV-SAMPLE-001", customer: c1, date: daysAgo(45, 11), method: "CASH", lines: [{ product: p1, qty: 2 }, { product: p2, qty: 3 }, { product: p8, qty: 4 }] },
    { invoice: "INV-SAMPLE-002", customer: c2, date: daysAgo(28, 15), method: "UPI", lines: [{ product: p4, qty: 2 }, { product: p5, qty: 2 }, { product: p10, qty: 1 }] },
    { invoice: "INV-SAMPLE-003", customer: c3, date: daysAgo(18, 18), method: "CARD", lines: [{ product: p1, qty: 1 }, { product: p8, qty: 6 }, { product: p11, qty: 5 }] },
    { invoice: "INV-SAMPLE-004", customer: c4, date: daysAgo(6, 11), method: "UPI", lines: [{ product: p2, qty: 4 }, { product: p7, qty: 3 }, { product: p11, qty: 4 }] },
    { invoice: "INV-SAMPLE-005", customer: c5, date: daysAgo(5, 16), method: "CASH", lines: [{ product: p1, qty: 2 }, { product: p5, qty: 2 }, { product: p12, qty: 1 }] },
    { invoice: "INV-SAMPLE-006", customer: c1, date: daysAgo(4, 14), method: "CARD", lines: [{ product: p4, qty: 3 }, { product: p10, qty: 2 }] },
    { invoice: "INV-SAMPLE-007", customer: c2, date: daysAgo(3, 18), method: "UPI", lines: [{ product: p8, qty: 5 }, { product: p2, qty: 2 }, { product: p6, qty: 1 }] },
    { invoice: "INV-SAMPLE-008", customer: c3, date: daysAgo(2, 12), method: "UPI", lines: [{ product: p1, qty: 1 }, { product: p7, qty: 4 }, { product: p11, qty: 6 }] },
    { invoice: "INV-SAMPLE-009", customer: c4, date: daysAgo(1, 17), method: "CARD", lines: [{ product: p5, qty: 3 }, { product: p10, qty: 2 }, { product: p12, qty: 2 }] },
    { invoice: "INV-SAMPLE-010", customer: c5, date: new Date(now.getTime() - 2 * 60 * 60 * 1000), method: "UPI", lines: [{ product: p1, qty: 1 }, { product: p2, qty: 2 }, { product: p8, qty: 3 }, { product: p11, qty: 2 }] },
  ];

  for (const s of samples) {
    let subtotal = 0;
    const itemCreates = s.lines.map((line) => {
      const lineTotal = Math.round(line.product.sellingPrice * line.qty * 100) / 100;
      subtotal += lineTotal;
      return {
        productId: line.product.id,
        productCode: line.product.productCode,
        productName: line.product.name,
        quantity: line.qty,
        purchasePrice: line.product.purchasePrice,
        unitPrice: line.product.sellingPrice,
        lineTotal,
      };
    });
    subtotal = Math.round(subtotal * 100) / 100;
    const taxRate = 5;
    const taxAmount = Math.round(((subtotal * taxRate) / 100) * 100) / 100;
    const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;

    await prisma.sale.create({
      data: {
        invoiceNumber: s.invoice,
        customerId: s.customer.id,
        customerName: s.customer.fullName,
        saleDate: s.date,
        subtotal,
        taxRate,
        taxAmount,
        totalAmount,
        paymentMethod: s.method,
        notes: "",
        items: { create: itemCreates },
      },
    });
  }
}
