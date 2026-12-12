import "dotenv/config";
import bcrypt from "bcryptjs";
import {
  AdminRole,
  DiscountType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { createPrismaClient } from "../src/lib/prisma";
import {
  DEFAULT_FEATURE_SETTINGS,
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_SHIPPING_SETTINGS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_THEME_SETTINGS,
} from "../src/types/settings";
import {
  getDefaultSectionConfig,
  type HomeSectionType,
} from "../src/types/storefront";

const prisma = createPrismaClient();

async function seedDefaultStorefrontContent() {
  const existingSections = await prisma.homeSection.count();
  if (existingSections === 0) {
    const defaultOrder: HomeSectionType[] = [
      "hero",
      "usp",
      "categories",
      "newArrivals",
      "promoBanner",
      "bestsellers",
      "occasions",
      "featured",
      "testimonials",
      "instagram",
      "newsletter",
    ];

    for (let i = 0; i < defaultOrder.length; i++) {
      const type = defaultOrder[i];
      await prisma.homeSection.create({
        data: {
          type,
          config: getDefaultSectionConfig(type) as Prisma.InputJsonValue,
          sortOrder: i,
          isActive: true,
        },
      });
    }
    console.log("Seeded default homepage sections.");
  }

  // Default Menus (header, footer-1, footer-2)
  const headerMenu = await prisma.menu.upsert({
    where: { name: "header" },
    update: {},
    create: { name: "header" },
  });
  const headerCount = await prisma.menuItem.count({
    where: { menuId: headerMenu.id },
  });
  if (headerCount === 0) {
    const newIn = await prisma.menuItem.create({
      data: {
        menuId: headerMenu.id,
        label: "New In",
        link: "/collections/new-arrivals",
        sortOrder: 0,
      },
    });
    const colHighlights = await prisma.menuItem.create({
      data: {
        menuId: headerMenu.id,
        parentId: newIn.id,
        label: "Highlights",
        link: "#",
        sortOrder: 0,
      },
    });
    await prisma.menuItem.createMany({
      data: [
        {
          menuId: headerMenu.id,
          parentId: colHighlights.id,
          label: "All New Arrivals",
          link: "/collections/new-arrivals",
          sortOrder: 0,
        },
        {
          menuId: headerMenu.id,
          parentId: colHighlights.id,
          label: "Bestsellers",
          link: "/collections/bestsellers",
          sortOrder: 1,
        },
      ],
    });
    await prisma.menuItem.createMany({
      data: [
        {
          menuId: headerMenu.id,
          label: "Shop All",
          link: "/collections/all",
          sortOrder: 1,
        },
        {
          menuId: headerMenu.id,
          label: "Featured",
          link: "/collections/featured",
          sortOrder: 2,
        },
      ],
    });
  }

  const footer1 = await prisma.menu.upsert({
    where: { name: "footer-1" },
    update: {},
    create: { name: "footer-1" },
  });
  if ((await prisma.menuItem.count({ where: { menuId: footer1.id } })) === 0) {
    await prisma.menuItem.createMany({
      data: [
        { menuId: footer1.id, label: "New Arrivals", link: "/collections/new-arrivals", sortOrder: 0 },
        { menuId: footer1.id, label: "Bestsellers", link: "/collections/bestsellers", sortOrder: 1 },
        { menuId: footer1.id, label: "All Products", link: "/collections/all", sortOrder: 2 },
      ],
    });
  }

  const footer2 = await prisma.menu.upsert({
    where: { name: "footer-2" },
    update: {},
    create: { name: "footer-2" },
  });
  if ((await prisma.menuItem.count({ where: { menuId: footer2.id } })) === 0) {
    await prisma.menuItem.createMany({
      data: [
        { menuId: footer2.id, label: "About Us", link: "/pages/about", sortOrder: 0 },
        { menuId: footer2.id, label: "Shipping & Delivery", link: "/pages/shipping", sortOrder: 1 },
        { menuId: footer2.id, label: "Returns & Exchanges", link: "/pages/returns", sortOrder: 2 },
        { menuId: footer2.id, label: "FAQ", link: "/pages/faq", sortOrder: 3 },
        { menuId: footer2.id, label: "Privacy Policy", link: "/pages/privacy", sortOrder: 4 },
        { menuId: footer2.id, label: "Terms & Conditions", link: "/pages/terms", sortOrder: 5 },
      ],
    });
  }

  // Default Static Pages
  const defaultPages = [
    {
      slug: "about",
      title: "About Us",
      content:
        "<h2>Our Story</h2><p>We partner with skilled makers and responsible workshops to bring thoughtfully crafted everyday essentials directly to you.</p>",
    },
    {
      slug: "faq",
      title: "Frequently Asked Questions",
      content:
        "<h2>Product Details & Options</h2><p>Each product page includes full specifications and option details to help you choose the right fit.</p><h2>Shipping & Delivery</h2><p>Orders are dispatched within 24–48 business hours with tracking details shared via email and SMS.</p>",
    },
    {
      slug: "shipping",
      title: "Shipping & Delivery",
      content:
        "<h2>Dispatch Timelines</h2><p>In-stock styles ship within 1–2 business days. Tracking links are sent automatically once dispatched.</p>",
    },
    {
      slug: "returns",
      title: "Returns & Exchanges",
      content:
        "<h2>Easy 7-Day Returns</h2><p>Unworn items with original tags intact are eligible for return or size exchange within 7 days of delivery.</p>",
    },
    {
      slug: "privacy",
      title: "Privacy Policy",
      content:
        "<h2>Your Privacy</h2><p>We collect only the contact and shipping details required to fulfil your orders and provide customer support.</p>",
    },
    {
      slug: "terms",
      title: "Terms & Conditions",
      content:
        "<h2>Terms of Use</h2><p>By accessing and placing an order on this storefront, you agree to our shipping, return, and privacy policies.</p>",
    },
  ];

  for (const p of defaultPages) {
    await prisma.page.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        title: p.title,
        content: p.content,
        isActive: true,
      },
    });
  }

  console.log("Verified default menus and static pages.");
}

async function seedDemoData() {
  console.log("Seeding demo catalog, customers, coupons, orders, and reviews...");

  const catDemoPrimary = await prisma.category.upsert({
    where: { slug: "demo-category" },
    update: {},
    create: {
      name: "Demo Category",
      slug: "demo-category",
      sortOrder: 1,
      isActive: true,
    },
  });

  const catDemoSub = await prisma.category.upsert({
    where: { slug: "demo-featured" },
    update: {},
    create: {
      name: "Demo Featured",
      slug: "demo-featured",
      parentId: catDemoPrimary.id,
      sortOrder: 2,
      isActive: true,
    },
  });

  const demoProducts = [
    {
      title: "[Demo] Signature Everyday Tote",
      slug: "demo-signature-everyday-tote",
      description: "<p>Sample demo product: durable heavyweight canvas tote with reinforced handles and interior pocket.</p>",
      fabricCare: "Heavyweight Canvas. Spot clean or cold gentle wash.",
      categoryId: catDemoSub.id,
      price: new Prisma.Decimal("1999.00"),
      comparePrice: new Prisma.Decimal("2499.00"),
      sku: "DEMO-PRD-001",
      tags: ["demo", "canvas", "everyday"],
      attributes: { material: "Canvas", edition: "Standard", care: "Spot clean" },
      isNew: true,
      isFeatured: true,
      variants: [
        { size: "Standard", color: "Sand", colorHex: "#d6c7b2", sku: "DEMO-PRD-001-SND", stock: 12 },
        { size: "Large", color: "Sand", colorHex: "#d6c7b2", sku: "DEMO-PRD-001-SND-L", stock: 15 },
        { size: "Standard", color: "Charcoal", colorHex: "#27272a", sku: "DEMO-PRD-001-CHR", stock: 4 },
      ],
    },
    {
      title: "[Demo] Matte Ceramic Mug",
      slug: "demo-matte-ceramic-mug",
      description: "<p>Sample demo product: handcrafted stoneware mug with a smooth satin-matte finish.</p>",
      fabricCare: "Stoneware Ceramic. Dishwasher and microwave safe.",
      categoryId: catDemoPrimary.id,
      price: new Prisma.Decimal("899.00"),
      comparePrice: null,
      sku: "DEMO-PRD-002",
      tags: ["demo", "ceramic", "minimal"],
      attributes: { material: "Stoneware", finish: "Matte", weight: "320g" },
      isBestseller: true,
      variants: [
        { size: "250ml", color: "Olive", colorHex: "#556b2f", sku: "DEMO-PRD-002-OLV-250", stock: 18 },
        { size: "350ml", color: "Olive", colorHex: "#556b2f", sku: "DEMO-PRD-002-OLV-350", stock: 10 },
      ],
    },
    {
      title: "[Demo] Woven Cotton Throw",
      slug: "demo-woven-cotton-throw",
      description: "<p>Sample demo product: breathable organic cotton throw woven for year-round comfort.</p>",
      fabricCare: "100% Organic Cotton. Machine wash cold, tumble dry low.",
      categoryId: catDemoSub.id,
      price: new Prisma.Decimal("2299.00"),
      comparePrice: new Prisma.Decimal("2699.00"),
      sku: "DEMO-PRD-003",
      tags: ["demo", "cotton", "woven"],
      attributes: { material: "Organic Cotton", style: "Woven", origin: "Small-Batch" },
      isNew: true,
      variants: [
        { size: "Standard", color: "Navy", colorHex: "#1e3a5f", sku: "DEMO-PRD-003-NVY-S", stock: 20 },
        { size: "Large", color: "Navy", colorHex: "#1e3a5f", sku: "DEMO-PRD-003-NVY-L", stock: 3 },
      ],
    },
  ];

  const productRecords = [];
  for (const p of demoProducts) {
    let existing = await prisma.product.findUnique({
      where: { slug: p.slug },
      include: { variants: true },
    });
    if (!existing) {
      existing = await prisma.product.create({
        data: {
          title: p.title,
          slug: p.slug,
          description: p.description,
          fabricCare: p.fabricCare,
          categoryId: p.categoryId,
          price: p.price,
          comparePrice: p.comparePrice,
          sku: p.sku,
          tags: p.tags,
          attributes: p.attributes,
          isNew: p.isNew ?? false,
          isBestseller: p.isBestseller ?? false,
          isFeatured: p.isFeatured ?? false,
          isActive: true,
          variants: {
            create: p.variants,
          },
        },
        include: { variants: true },
      });
    }
    productRecords.push(existing);
  }

  const couponDemo = await prisma.coupon.upsert({
    where: { code: "DEMO10" },
    update: {},
    create: {
      code: "DEMO10",
      type: DiscountType.PERCENT,
      value: new Prisma.Decimal("10.00"),
      minOrder: new Prisma.Decimal("1500.00"),
      maxDiscount: new Prisma.Decimal("500.00"),
      usageLimit: 100,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "DEMO250" },
    update: {},
    create: {
      code: "DEMO250",
      type: DiscountType.FLAT,
      value: new Prisma.Decimal("250.00"),
      minOrder: new Prisma.Decimal("2000.00"),
      isActive: true,
    },
  });

  const demoCustomersData = [
    {
      name: "Demo Customer 1",
      email: "demo-customer-1@example.com",
      phone: "+1 555 010 1001",
      address: {
        name: "Demo Customer 1",
        phone: "+1 555 010 1001",
        line1: "101 Demo Avenue",
        city: "Sample City",
        state: "State",
        pincode: "100001",
        isDefault: true,
      },
    },
    {
      name: "Demo Customer 2",
      email: "demo-customer-2@example.com",
      phone: "+1 555 010 1002",
      address: {
        name: "Demo Customer 2",
        phone: "+1 555 010 1002",
        line1: "202 Demo Boulevard",
        line2: "Suite 4",
        city: "Sample City",
        state: "State",
        pincode: "100002",
        isDefault: true,
      },
    },
    {
      name: "Demo Customer 3",
      email: "demo-customer-3@example.com",
      phone: "+1 555 010 1003",
      address: {
        name: "Demo Customer 3",
        phone: "+1 555 010 1003",
        line1: "303 Demo Lane",
        city: "Sample City",
        state: "State",
        pincode: "100003",
        isDefault: true,
      },
    },
  ];

  const customers = [];
  for (const dc of demoCustomersData) {
    let customer = await prisma.customer.findUnique({
      where: { email: dc.email },
      include: { addresses: true },
    });
    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          name: dc.name,
          email: dc.email,
          phone: dc.phone,
          addresses: { create: dc.address },
        },
        include: { addresses: true },
      });
    }
    customers.push(customer);
  }

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const v1 = productRecords[0]?.variants[0];
  const v2 = productRecords[1]?.variants[0];
  const v3 = productRecords[2]?.variants[0];

  const demoOrders = [
    {
      orderNumber: "ORD-DEMO-1001",
      customer: customers[0],
      status: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.ONLINE,
      paymentRef: "pay_demo_90123",
      courier: "Demo Courier",
      trackingId: "DEMO778899001",
      couponId: couponDemo.id,
      discount: new Prisma.Decimal("349.90"),
      shippingFee: new Prisma.Decimal("0.00"),
      createdAt: new Date(now - 5 * dayMs),
      items: v1
        ? [
            {
              variantId: v1.id,
              title: productRecords[0].title,
              size: v1.size,
              color: v1.color,
              price: productRecords[0].price,
              quantity: 1,
            },
          ]
        : [],
    },
    {
      orderNumber: "ORD-DEMO-1002",
      customer: customers[1],
      status: OrderStatus.SHIPPED,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.ONLINE,
      paymentRef: "pay_demo_90456",
      courier: "Demo Express",
      trackingId: "DEMO445566778",
      couponId: null,
      discount: new Prisma.Decimal("0.00"),
      shippingFee: new Prisma.Decimal("99.00"),
      createdAt: new Date(now - 2 * dayMs),
      items: v2
        ? [
            {
              variantId: v2.id,
              title: productRecords[1].title,
              size: v2.size,
              color: v2.color,
              price: productRecords[1].price,
              quantity: 1,
            },
          ]
        : [],
    },
    {
      orderNumber: "ORD-DEMO-1003",
      customer: customers[2],
      status: OrderStatus.PENDING,
      paymentStatus: PaymentStatus.PENDING,
      paymentMethod: PaymentMethod.COD,
      paymentRef: null,
      courier: null,
      trackingId: null,
      couponId: null,
      discount: new Prisma.Decimal("0.00"),
      shippingFee: new Prisma.Decimal("49.00"),
      createdAt: new Date(now - 1 * dayMs),
      items: v3
        ? [
            {
              variantId: v3.id,
              title: productRecords[2].title,
              size: v3.size,
              color: v3.color,
              price: productRecords[2].price,
              quantity: 1,
            },
          ]
        : [],
    },
    {
      orderNumber: "ORD-DEMO-1004",
      customer: customers[0],
      status: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.ONLINE,
      paymentRef: "pay_demo_90999",
      courier: null,
      trackingId: null,
      couponId: null,
      discount: new Prisma.Decimal("0.00"),
      shippingFee: new Prisma.Decimal("0.00"),
      createdAt: new Date(now - 3 * 60 * 60 * 1000),
      items: v1 && v2
        ? [
            {
              variantId: v1.id,
              title: productRecords[0].title,
              size: v1.size,
              color: v1.color,
              price: productRecords[0].price,
              quantity: 1,
            },
            {
              variantId: v2.id,
              title: productRecords[1].title,
              size: v2.size,
              color: v2.color,
              price: productRecords[1].price,
              quantity: 1,
            },
          ]
        : [],
    },
  ];

  for (const ord of demoOrders) {
    if (ord.items.length === 0) continue;
    const exists = await prisma.order.findUnique({
      where: { orderNumber: ord.orderNumber },
      select: { id: true },
    });
    if (exists) continue;

    const subtotalNum = ord.items.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0
    );
    const totalNum = Math.max(
      0,
      subtotalNum - Number(ord.discount) + Number(ord.shippingFee)
    );
    const addr = ord.customer.addresses[0];

    await prisma.order.create({
      data: {
        orderNumber: ord.orderNumber,
        customerId: ord.customer.id,
        email: ord.customer.email,
        phone: ord.customer.phone || "+1 555 010 0000",
        shippingAddr: addr
          ? {
              name: addr.name,
              phone: addr.phone,
              line1: addr.line1,
              line2: addr.line2 ?? "",
              city: addr.city,
              state: addr.state,
              pincode: addr.pincode,
            }
          : {
              name: ord.customer.name,
              phone: ord.customer.phone || "",
              line1: "Demo Address",
              city: "Sample City",
              state: "State",
              pincode: "100001",
            },
        subtotal: new Prisma.Decimal(subtotalNum.toFixed(2)),
        discount: ord.discount,
        shippingFee: ord.shippingFee,
        total: new Prisma.Decimal(totalNum.toFixed(2)),
        couponId: ord.couponId,
        status: ord.status,
        paymentStatus: ord.paymentStatus,
        paymentMethod: ord.paymentMethod,
        paymentRef: ord.paymentRef,
        courier: ord.courier,
        trackingId: ord.trackingId,
        createdAt: ord.createdAt,
        items: {
          create: ord.items,
        },
      },
    });
  }

  const existingReviewsCount = await prisma.review.count();
  if (existingReviewsCount === 0 && productRecords.length >= 3) {
    await prisma.review.createMany({
      data: [
        {
          productId: productRecords[0].id,
          customerId: customers[0].id,
          name: customers[0].name,
          rating: 5,
          title: "[Demo] Great build quality",
          body: "Sample review: sturdy material and clean finishing for everyday use.",
          isApproved: true,
        },
        {
          productId: productRecords[1].id,
          customerId: customers[1].id,
          name: customers[1].name,
          rating: 4,
          title: "[Demo] Clean design and finish",
          body: "Sample review: arrived well packaged and matches the photos.",
          isApproved: true,
        },
        {
          productId: productRecords[2].id,
          customerId: customers[2].id,
          name: customers[2].name,
          rating: 5,
          title: "[Demo] Everyday essential",
          body: "Sample review: soft texture and fast delivery.",
          isApproved: false,
        },
        {
          productId: productRecords[0].id,
          customerId: customers[1].id,
          name: customers[1].name,
          rating: 3,
          title: "[Demo] Good value",
          body: "Sample review: useful everyday option with solid construction.",
          isApproved: false,
        },
      ],
    });
  }

  console.log("Demo seed completed.");
}

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = (process.env.SEED_ADMIN_NAME || "Store Owner").trim();

  if (!email || !password) {
    throw new Error(
      "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in .env before running the seed."
    );
  }

  if (password.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters long.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.admin.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role: AdminRole.OWNER,
      isActive: true,
    },
    create: {
      name,
      email,
      passwordHash,
      role: AdminRole.OWNER,
      isActive: true,
    },
  });

  console.log(`Seeded OWNER admin: ${email}`);

  const defaultSettings = [
    { key: "theme", value: DEFAULT_THEME_SETTINGS },
    { key: "site", value: DEFAULT_SITE_SETTINGS },
    { key: "shipping", value: DEFAULT_SHIPPING_SETTINGS },
    { key: "payments", value: DEFAULT_PAYMENT_SETTINGS },
    { key: "features", value: DEFAULT_FEATURE_SETTINGS },
  ];

  for (const entry of defaultSettings) {
    await prisma.setting.upsert({
      where: { key: entry.key },
      update: {},
      create: {
        key: entry.key,
        value: entry.value as unknown as object,
      },
    });
  }

  console.log("Verified default store settings rows.");

  await seedDefaultStorefrontContent();

  const includeDemo =
    process.argv.includes("--demo") || process.env.SEED_DEMO === "true";
  if (includeDemo) {
    await seedDemoData();
  }
}

main()
  .catch((err) => {
    console.error("Seed failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
