import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const demoAccounts = [
    {
      name: "Admin UPRAK",
      email: "admin@uprakhotel.local",
      phone: "6281111111111",
      password: "Admin123!",
      role: "ADMIN",
    },
    {
      name: "Manager UPRAK",
      email: "manager@uprakhotel.local",
      phone: "6282222222222",
      password: "Manager123!",
      role: "MANAGER",
    },
    {
      name: "Staff UPRAK",
      email: "staff@uprakhotel.local",
      phone: "6283333333333",
      password: "Staff123!",
      role: "STAFF",
    },
    {
      name: "Customer Demo",
      email: "customer@uprakhotel.local",
      phone: "6284444444444",
      password: "Customer123!",
      role: "CUSTOMER",
    },
  ];

  for (const account of demoAccounts) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: {
        name: account.name,
        phone: account.phone,
        passwordHash,
        role: account.role,
        status: "ACTIVE",
      },
      create: {
        name: account.name,
        email: account.email,
        phone: account.phone,
        passwordHash,
        role: account.role,
        status: "ACTIVE",
      },
    });

    if (account.role === "CUSTOMER") {
      await prisma.customer.upsert({
        where: { userId: user.id },
        update: {
          fullName: account.name,
          phone: account.phone,
        },
        create: {
          userId: user.id,
          fullName: account.name,
          phone: account.phone,
        },
      });
    }
  }

  const facilities = await Promise.all([
    prisma.facility.upsert({
      where: { name: "Wi-Fi" },
      update: {},
      create: { name: "Wi-Fi", icon: "wifi" },
    }),
    prisma.facility.upsert({
      where: { name: "Air Conditioning" },
      update: {},
      create: { name: "Air Conditioning", icon: "snowflake" },
    }),
    prisma.facility.upsert({
      where: { name: "Breakfast" },
      update: {},
      create: { name: "Breakfast", icon: "coffee" },
    }),
  ]);

  const roomTypes = [
    {
      name: "Boutique Deluxe",
      description: "Kamar hangat dengan pemandangan taman.",
      basePrice: "650000",
      capacity: 2,
      sizeSqm: 28,
    },
    {
      name: "Garden Suite",
      description: "Suite luas dengan ruang istirahat privat.",
      basePrice: "950000",
      capacity: 3,
      sizeSqm: 42,
    },
  ];

  for (const roomType of roomTypes) {
    const created = await prisma.roomType.upsert({
      where: { name: roomType.name },
      update: {
        description: roomType.description,
        basePrice: roomType.basePrice,
        capacity: roomType.capacity,
        sizeSqm: roomType.sizeSqm,
      },
      create: roomType,
    });

    await prisma.roomTypeFacility.createMany({
      data: facilities.map((facility) => ({
        roomTypeId: created.id,
        facilityId: facility.id,
      })),
      skipDuplicates: true,
    });
  }

  const deluxe = await prisma.roomType.findUniqueOrThrow({
    where: { name: "Boutique Deluxe" },
  });
  const suite = await prisma.roomType.findUniqueOrThrow({
    where: { name: "Garden Suite" },
  });

  await Promise.all([
    prisma.room.upsert({
      where: { roomNumber: "101" },
      update: { roomTypeId: deluxe.id, status: "AVAILABLE" },
      create: { roomNumber: "101", floor: 1, roomTypeId: deluxe.id, status: "AVAILABLE" },
    }),
    prisma.room.upsert({
      where: { roomNumber: "102" },
      update: { roomTypeId: deluxe.id, status: "AVAILABLE" },
      create: { roomNumber: "102", floor: 1, roomTypeId: deluxe.id, status: "AVAILABLE" },
    }),
    prisma.room.upsert({
      where: { roomNumber: "201" },
      update: { roomTypeId: suite.id, status: "AVAILABLE" },
      create: { roomNumber: "201", floor: 2, roomTypeId: suite.id, status: "AVAILABLE" },
    }),
  ]);
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
