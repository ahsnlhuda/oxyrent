import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting OxyRent Pro database seeding...');

  // Clean existing data
  await prisma.auditLog.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.deliveryOrder.deleteMany();
  await prisma.returnItem.deleteMany();
  await prisma.returnTransaction.deleteMany();
  await prisma.rentalAccessory.deleteMany();
  await prisma.saleAccessory.deleteMany();
  await prisma.rentalItem.deleteMany();
  await prisma.rental.deleteMany();
  await prisma.cylinderSaleItem.deleteMany();
  await prisma.cylinderSale.deleteMany();
  await prisma.cylinderPurchase.deleteMany();
  await prisma.refillTransaction.deleteMany();
  await prisma.priceList.deleteMany();
  await prisma.accessory.deleteMany();
  await prisma.cylinder.deleteMany();

  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.role.deleteMany();

  // 1. Roles
  const roleSuperAdmin = await prisma.role.create({
    data: { name: 'SUPER_ADMIN', description: 'Akses penuh ke seluruh sistem dan semua cabang' },
  });
  const roleOwner = await prisma.role.create({
    data: { name: 'OWNER', description: 'Akses dashboard bisnis, laporan omzet, laba, dan stok' },
  });
  const roleAdmin = await prisma.role.create({
    data: { name: 'ADMIN', description: 'Admin Operasional untuk input sewa, pengembalian, isi ulang, dan stok' },
  });
  const roleKurir = await prisma.role.create({
    data: { name: 'KURIR', description: 'Kurir pengantar dan penjemput tabung oksigen' },
  });

  console.log('✅ Roles created');

  // 2. Branches
  const branchJakarta = await prisma.branch.create({
    data: {
      name: 'OxyRent Cabang Jakarta Selatan',
      address: 'Jl. Raya Pasar Minggu No. 45, Pancoran',
      phone: '021-79182345',
      city: 'Jakarta Selatan',
    },
  });

  const branchSurabaya = await prisma.branch.create({
    data: {
      name: 'OxyRent Cabang Surabaya',
      address: 'Jl. Ngagel Jaya Selatan No. 88, Gubeng',
      phone: '031-5034567',
      city: 'Surabaya',
    },
  });

  console.log('✅ Branches created');

  // Passwords
  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  const ownerPasswordHash = await bcrypt.hash('Owner123!', 10);
  const kurirPasswordHash = await bcrypt.hash('Kurir123!', 10);
  const superAdminPasswordHash = await bcrypt.hash('SuperAdmin2026!', 10);

  // 3. Users - Primary Non-Demo Super Admin
  const userPrimarySuperAdmin = await prisma.user.create({
    data: {
      name: 'Administrator Utama OxyRent',
      email: 'admin@oxyrent.id',
      phone: '081288889999',
      passwordHash: superAdminPasswordHash,
      roleId: roleSuperAdmin.id,
      branchId: branchJakarta.id,
    },
  });

  // Demo Users
  const userSuperAdmin = await prisma.user.create({
    data: {
      name: 'Budi Santoso (Super Admin Demo)',
      email: 'admin@oxyrent.local',
      phone: '081234567890',
      passwordHash: adminPasswordHash,
      roleId: roleSuperAdmin.id,
      branchId: branchJakarta.id,
    },
  });


  const userOwner = await prisma.user.create({
    data: {
      name: 'H. Hendra Wijaya (Owner)',
      email: 'owner@oxyrent.local',
      phone: '081122334455',
      passwordHash: ownerPasswordHash,
      roleId: roleOwner.id,
      branchId: branchJakarta.id,
    },
  });

  const userAdminOps = await prisma.user.create({
    data: {
      name: 'Siti Rahmawati (Admin Ops)',
      email: 'operasional@oxyrent.local',
      phone: '081399887766',
      passwordHash: adminPasswordHash,
      roleId: roleAdmin.id,
      branchId: branchJakarta.id,
    },
  });

  const userKurir = await prisma.user.create({
    data: {
      name: 'Agus Pratama (Kurir)',
      email: 'kurir@oxyrent.local',
      phone: '085711223344',
      passwordHash: kurirPasswordHash,
      roleId: roleKurir.id,
      branchId: branchJakarta.id,
    },
  });

  console.log('✅ Users created with hashed passwords');

  // 4. Price Lists
  const sizes = [
    { size: '1m3', daily: 30000, weekly: 180000, monthly: 600000, refill: 45000, deposit: 500000 },
    { size: '1.5m3', daily: 40000, weekly: 240000, monthly: 800000, refill: 55000, deposit: 750000 },
    { size: '2m3', daily: 50000, weekly: 300000, monthly: 1000000, refill: 70000, deposit: 1000000 },
    { size: '6m3', daily: 90000, weekly: 550000, monthly: 1800000, refill: 150000, deposit: 2000000 },
  ];

  for (const s of sizes) {
    await prisma.priceList.create({
      data: {
        branchId: branchJakarta.id,
        cylinderSize: s.size,
        rentalDaily: s.daily,
        rentalWeekly: s.weekly,
        rentalMonthly: s.monthly,
        refillPrice: s.refill,
        depositAmount: s.deposit,
        deliveryFee: 25000,
        pickupFee: 25000,
      },
    });

    await prisma.priceList.create({
      data: {
        branchId: branchSurabaya.id,
        cylinderSize: s.size,
        rentalDaily: s.daily,
        rentalWeekly: s.weekly,
        rentalMonthly: s.monthly,
        refillPrice: s.refill,
        depositAmount: s.deposit,
        deliveryFee: 20000,
        pickupFee: 20000,
      },
    });
  }

  console.log('✅ Price lists created');

  // 5. Customers
  const customer1 = await prisma.customer.create({
    data: {
      branchId: branchJakarta.id,
      name: 'Dr. Ahmad Hidayat',
      nik: '3174012005850001',
      phone: '081298765432',
      address: 'Klinik Medika Utama, Jl. Tebet Raya No. 12',
      district: 'Tebet',
      city: 'Jakarta Selatan',
      notes: 'Pasien butuh suplai harian oksigen medis 1m3',
    },
  });

  const customer2 = await prisma.customer.create({
    data: {
      branchId: branchJakarta.id,
      name: 'Ibu Ratna Dewi',
      nik: '3174025110780003',
      phone: '081311223344',
      address: 'Jl. Pejaten Barat No. 8A, RT 02/RW 07',
      district: 'Pasar Minggu',
      city: 'Jakarta Selatan',
      notes: 'Terapi asma kronis keluarga',
    },
  });

  const customer3 = await prisma.customer.create({
    data: {
      branchId: branchJakarta.id,
      name: 'PT Bengkel Las Jaya Mandiri',
      nik: '3175051203900002',
      phone: '085644332211',
      address: 'Jl. Industrial Kalibata No. 99',
      district: 'Pancasari',
      city: 'Jakarta Selatan',
      notes: 'Penggunaan oksigen industri pemotongan besi',
    },
  });

  const customer4 = await prisma.customer.create({
    data: {
      branchId: branchJakarta.id,
      name: 'Pak Bambang Susilo',
      nik: '3174091508650004',
      phone: '087855443322',
      address: 'Komplek Pertanian No. 15, Ragunan',
      district: 'Pasar Minggu',
      city: 'Jakarta Selatan',
      notes: 'Perawatan lansia di rumah',
    },
  });

  console.log('✅ Customers created');

  // 6. Cylinders
  const cylindersData = [
    { serial: 'OXY-MED-1M3-001', size: '1m3', type: 'medis', status: 'FULL', hydrotest: new Date('2027-05-15'), service: new Date('2026-01-10') },
    { serial: 'OXY-MED-1M3-002', size: '1m3', type: 'medis', status: 'FULL', hydrotest: new Date('2027-06-20'), service: new Date('2026-02-01') },
    { serial: 'OXY-MED-1M3-003', size: '1m3', type: 'medis', status: 'RENTED', hydrotest: new Date('2027-04-10'), service: new Date('2026-01-15') },
    { serial: 'OXY-MED-1.5M3-001', size: '1.5m3', type: 'medis', status: 'FULL', hydrotest: new Date('2026-08-25'), service: new Date('2025-12-01') }, // Hydrotest warning soon!
    { serial: 'OXY-MED-2M3-001', size: '2m3', type: 'medis', status: 'EMPTY', hydrotest: new Date('2027-11-05'), service: new Date('2026-03-01') },
    { serial: 'OXY-MED-2M3-002', size: '2m3', type: 'medis', status: 'RENTED', hydrotest: new Date('2027-09-12'), service: new Date('2026-02-20') },
    { serial: 'OXY-MED-6M3-001', size: '6m3', type: 'medis', status: 'FULL', hydrotest: new Date('2028-01-30'), service: new Date('2026-04-05') },
    { serial: 'OXY-MED-6M3-002', size: '6m3', type: 'medis', status: 'SERVICE', hydrotest: new Date('2026-09-01'), service: new Date('2026-07-25') }, // Needs service!
    { serial: 'OXY-IND-6M3-101', size: '6m3', type: 'industri', status: 'FULL', hydrotest: new Date('2027-08-14'), service: new Date('2026-03-10') },
    { serial: 'OXY-IND-6M3-102', size: '6m3', type: 'industri', status: 'RENTED', hydrotest: new Date('2027-07-18'), service: new Date('2026-02-15') },
  ];

  const createdCylinders = [];
  for (const c of cylindersData) {
    const cyl = await prisma.cylinder.create({
      data: {
        branchId: branchJakarta.id,
        serialNumber: c.serial,
        qrCode: `QR-${c.serial}`,
        size: c.size,
        type: c.type,
        status: c.status,
        hydrotestDate: c.hydrotest,
        serviceDate: c.service,
        condition: 'Sangat Baik',
        purchaseDate: new Date('2024-01-15'),
        purchasePrice: c.size === '6m3' ? 2500000 : 1200000,
        notes: `Tabung Oksigen ${c.type} ${c.size}`,
      },
    });
    createdCylinders.push(cyl);
  }

  console.log('✅ Cylinders created');

  // 7. Rentals (Sewa Tabung)
  // Rental 1: Active
  const startDate1 = new Date('2026-08-05');
  const dueDate1 = new Date('2026-08-12');
  const rental1 = await prisma.rental.create({
    data: {
      branchId: branchJakarta.id,
      customerId: customer1.id,
      userId: userAdminOps.id,
      invoiceNumber: 'SW-20260805-0001',
      startDate: startDate1,
      dueDate: dueDate1,
      rentalType: 'WEEKLY',
      subtotal: 180000,
      deliveryFee: 25000,
      discount: 0,
      depositAmount: 500000,
      totalAmount: 705000,
      paidAmount: 705000,
      paymentStatus: 'PAID',
      status: 'ACTIVE',
      notes: 'Pengantaran via kurir jam 10 pagi',
      rentalItems: {
        create: [
          {
            cylinderId: createdCylinders[2].id, // OXY-MED-1M3-003
            rentalPrice: 180000,
            qty: 1,
          },
        ],
      },
    },
  });

  // Rental 2: Overdue (Terlambat)
  const startDate2 = new Date('2026-07-28');
  const dueDate2 = new Date('2026-08-04'); // Due 5 days ago!
  const rental2 = await prisma.rental.create({
    data: {
      branchId: branchJakarta.id,
      customerId: customer2.id,
      userId: userAdminOps.id,
      invoiceNumber: 'SW-20260728-0002',
      startDate: startDate2,
      dueDate: dueDate2,
      rentalType: 'WEEKLY',
      subtotal: 300000,
      deliveryFee: 25000,
      discount: 0,
      depositAmount: 1000000,
      totalAmount: 1325000,
      paidAmount: 1325000,
      paymentStatus: 'PAID',
      status: 'OVERDUE',
      notes: 'Penyewa minta pengingat via WhatsApp',
      rentalItems: {
        create: [
          {
            cylinderId: createdCylinders[5].id, // OXY-MED-2M3-002
            rentalPrice: 300000,
            qty: 1,
          },
        ],
      },
    },
  });

  // Delivery order for Rental 1
  await prisma.deliveryOrder.create({
    data: {
      rentalId: rental1.id,
      courierId: userKurir.id,
      orderType: 'DELIVERY',
      address: customer1.address,
      latitude: -6.2297,
      longitude: 106.8467,
      scheduledAt: new Date('2026-08-05T09:00:00Z'),
      completedAt: new Date('2026-08-05T10:30:00Z'),
      status: 'COMPLETED',
      notes: 'Diserahkan langsung ke Dr. Ahmad',
    },
  });

  // Delivery order for Rental 2 Pickup (scheduled today)
  await prisma.deliveryOrder.create({
    data: {
      rentalId: rental2.id,
      courierId: userKurir.id,
      orderType: 'PICKUP',
      address: customer2.address,
      latitude: -6.2750,
      longitude: 106.8320,
      scheduledAt: new Date('2026-08-09T14:00:00Z'),
      status: 'ON_THE_WAY',
      notes: 'Jemput tabung 2m3 di rumah Ibu Ratna',
    },
  });

  // Payment for Rental 1
  await prisma.payment.create({
    data: {
      branchId: branchJakarta.id,
      rentalId: rental1.id,
      paymentDate: startDate1,
      method: 'QRIS',
      amount: 705000,
      referenceNumber: 'QRIS-20260805-99812',
      notes: 'Pembayaran sewa + deposit lunas via QRIS',
    },
  });

  // Payment for Rental 2
  await prisma.payment.create({
    data: {
      branchId: branchJakarta.id,
      rentalId: rental2.id,
      paymentDate: startDate2,
      method: 'BANK_TRANSFER',
      amount: 1325000,
      referenceNumber: 'TRF-BCA-887123',
      notes: 'Transfer Bank BCA',
    },
  });

  // 8. Refill Transaction (Isi Ulang)
  await prisma.refillTransaction.create({
    data: {
      branchId: branchJakarta.id,
      cylinderId: createdCylinders[0].id,
      customerId: customer1.id,
      userId: userAdminOps.id,
      refillDate: new Date('2026-08-09T08:30:00Z'),
      pressureBefore: 10,
      pressureAfter: 150,
      refillPrice: 45000,
      operatorName: 'Siti Rahmawati',
      notes: 'Pengisian ulang harian tabung medis 1m3',
      payments: {
        create: [
          {
            branchId: branchJakarta.id,
            paymentDate: new Date('2026-08-09T08:35:00Z'),
            method: 'CASH',
            amount: 45000,
            referenceNumber: 'CSH-RF-001',
            notes: 'Bayar tunai di tempat',
          },
        ],
      },
    },
  });

  // 9. Accessories & Companion Equipment (Alat Pendamping)
  const accessoriesData = [
    { name: 'Regulator Oksigen Medis (Flowmeter + Humidifier)', code: 'ACC-REG-01', category: 'regulator', stock: 25, salePrice: 250000, rentalPrice: 20000, isRentable: true },
    { name: 'Troli Tabung Oksigen (1m³ / 1.5m³ / 2m³)', code: 'ACC-TRO-01', category: 'troli', stock: 15, salePrice: 180000, rentalPrice: 15000, isRentable: true },
    { name: 'Selang Oksigen Nasal Cannula Dewasa', code: 'ACC-CAN-01', category: 'selang', stock: 50, salePrice: 15000, rentalPrice: 0, isRentable: false },
    { name: 'Masker Oksigen Non-Rebreathing Medis', code: 'ACC-MSK-01', category: 'masker', stock: 30, salePrice: 25000, rentalPrice: 0, isRentable: false },
    { name: 'Pulse Oximeter Digital (Cek Oksigen Darah)', code: 'ACC-OXI-01', category: 'oximeter', stock: 20, salePrice: 150000, rentalPrice: 25000, isRentable: true },
    { name: 'Kunci Pas Tabung Oksigen Medis', code: 'ACC-KNC-01', category: 'aksesoris', stock: 40, salePrice: 20000, rentalPrice: 0, isRentable: false },
  ];

  for (const acc of accessoriesData) {
    await prisma.accessory.create({
      data: {
        branchId: branchJakarta.id,
        name: acc.name,
        code: acc.code,
        category: acc.category,
        stock: acc.stock,
        salePrice: acc.salePrice,
        rentalPrice: acc.rentalPrice,
        isRentable: acc.isRentable,
      },
    });

    await prisma.accessory.create({
      data: {
        branchId: branchSurabaya.id,
        name: acc.name,
        code: `${acc.code}-SBY`,
        category: acc.category,
        stock: acc.stock,
        salePrice: acc.salePrice,
        rentalPrice: acc.rentalPrice,
        isRentable: acc.isRentable,
      },
    });
  }

  console.log('✅ Accessories & Companion Equipment created');


  console.log('✅ Sample transactions created (Rentals, Payments, Deliveries, Refills)');
  console.log('🎉 Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
