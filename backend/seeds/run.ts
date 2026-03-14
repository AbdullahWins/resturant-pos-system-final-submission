import bcrypt from 'bcryptjs';
import { prisma } from "../src/config/database";

async function seed(): Promise<void> {
  // Create HQ user
  const hqHash = await bcrypt.hash("hq123456", 10);
  await prisma.user.upsert({
    where: { email: "hq@company.com" },
    update: {},
    create: {
      email: "hq@company.com",
      password_hash: hqHash,
      role: "hq",
    },
  });

  // Create outlets
  const outlets = [
    {
      name: "Downtown Outlet",
      address: "123 Main Street, City",
      code: "DT-01",
    },
    { name: "Mall Outlet", address: "456 Mall Road, City", code: "ML-02" },
  ];

  for (const o of outlets) {
    const outlet = await prisma.outlet.upsert({
      where: { code: o.code },
      update: {
        name: o.name,
        address: o.address,
      },
      create: {
        name: o.name,
        address: o.address,
        code: o.code,
      },
      select: { id: true },
    });
    const outletId = outlet.id;

    // Create outlet user
    const hash = await bcrypt.hash("outlet123", 10);
    const email = `${o.code.toLowerCase().replace("-", "")}@company.com`;
    await prisma.user.upsert({
      where: { email },
      update: {
        password_hash: hash,
        role: "outlet",
        outlet_id: outletId,
      },
      create: {
        email,
        password_hash: hash,
        role: "outlet",
        outlet_id: outletId,
      },
    });
  }

  // Create menu items
  const menuItems = [
    {
      name: "Nasi Lemak",
      description: "Coconut rice with sambal",
      base_price: 8.5,
      category: "Rice",
    },
    {
      name: "Char Kway Teow",
      description: "Stir-fried flat noodles",
      base_price: 9.0,
      category: "Noodles",
    },
    {
      name: "Roti Canai",
      description: "Flaky flatbread with curry",
      base_price: 3.5,
      category: "Bread",
    },
    {
      name: "Teh Tarik",
      description: "Pulled milk tea",
      base_price: 2.5,
      category: "Drinks",
    },
    {
      name: "Milo Ais",
      description: "Iced Milo",
      base_price: 2.5,
      category: "Drinks",
    },
    {
      name: "Mee Goreng",
      description: "Fried yellow noodles",
      base_price: 8.0,
      category: "Noodles",
    },
  ];

  const menuIds: string[] = [];
  for (const m of menuItems) {
    const existing = await prisma.menuItem.findFirst({
      where: {
        name: m.name,
        category: m.category,
      },
      select: { id: true },
    });

    if (existing) {
      menuIds.push(existing.id);
      continue;
    }

    const created = await prisma.menuItem.create({
      data: m,
      select: { id: true },
    });
    menuIds.push(created.id);
  }

  // Assign all menu items to all outlets with initial inventory
  const allOutlets = await prisma.outlet.findMany({
    select: { id: true },
  });

  for (const outlet of allOutlets) {
    const outletId = outlet.id;
    for (const menuId of menuIds) {
      await prisma.outletMenuItem.upsert({
        where: {
          outlet_id_menu_item_id: {
            outlet_id: outletId,
            menu_item_id: menuId,
          },
        },
        update: {},
        create: {
          outlet_id: outletId,
          menu_item_id: menuId,
        },
      });

      await prisma.inventory.upsert({
        where: {
          outlet_id_menu_item_id: {
            outlet_id: outletId,
            menu_item_id: menuId,
          },
        },
        update: {},
        create: {
          outlet_id: outletId,
          menu_item_id: menuId,
          quantity: 50,
        },
      });
    }
  }

  console.log("Seed completed");
  console.log("HQ login: hq@company.com / hq123456");
  console.log("Outlet 1 login: dt01@company.com / outlet123");
  console.log("Outlet 2 login: ml02@company.com / outlet123");
  await prisma.$disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
