import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';
import { generateDocumentNumber } from '../utils/documentNumber';


export const getRentals = async (req: AuthRequest, res: Response) => {
  try {
    const { search, status, paymentStatus, customerId, branchId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (status) where.status = status as string;
    if (paymentStatus) where.paymentStatus = paymentStatus as string;
    if (customerId) where.customerId = customerId as string;

    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search as string } },
        { customer: { name: { contains: search as string } } },
        { customer: { phone: { contains: search as string } } },
      ];
    }

    const rentals = await prisma.rental.findMany({
      where,
      include: {
        customer: true,
        user: { select: { name: true } },
        rentalItems: { include: { cylinder: true } },
        rentalAccessories: { include: { accessory: true } },
        payments: true,
        deliveryOrders: true,
        returnTransaction: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(rentals);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data sewa.' });
  }
};

export const getRentalById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const rental = await prisma.rental.findUnique({
      where: { id },
      include: {
        customer: true,
        user: { select: { name: true } },
        branch: true,
        rentalItems: { include: { cylinder: true } },
        rentalAccessories: { include: { accessory: true } },
        payments: { orderBy: { paymentDate: 'asc' } },

        deliveryOrders: { include: { courier: { select: { name: true, phone: true } } } },
        returnTransaction: { include: { returnItems: { include: { cylinder: true } } } },
      },
    });

    if (!rental) return res.status(404).json({ error: 'Data sewa tidak ditemukan.' });

    return res.json(rental);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil detail sewa.' });
  }
};

export const createRental = async (req: AuthRequest, res: Response) => {
  try {
    const {
      customerId,
      cylinderIds, // Array of string IDs
      accessories = [], // Optional array of { accessoryId, qty, isRented }
      rentalType = 'DAILY', // DAILY, WEEKLY, MONTHLY
      fulfillmentMethod = 'DIKIRIM', // DIKIRIM, DIAMBIL_SENDIRI
      duration = 1,
      deliveryFee = 0,
      discount = 0,
      paidAmount = 0,
      paymentMethod = 'CASH',
      needsDelivery = false,
      deliveryAddress,
      notes,
    } = req.body;

    const isDelivery = fulfillmentMethod === 'DIKIRIM';
    const actualDeliveryFee = isDelivery ? parseFloat(deliveryFee || 0) : 0;


    if (!customerId || !cylinderIds || !Array.isArray(cylinderIds) || cylinderIds.length === 0) {
      return res.status(400).json({ error: 'Pelanggan dan minimal 1 tabung harus dipilih.' });
    }

    const branchId = req.user?.branchId;
    const userId = req.user?.userId;

    // Verify cylinders availability
    const cylinders = await prisma.cylinder.findMany({
      where: {
        id: { in: cylinderIds },
      },
    });

    if (cylinders.length !== cylinderIds.length) {
      return res.status(400).json({ error: 'Beberapa tabung yang dipilih tidak ditemukan.' });
    }

    const unavailableCylinders = cylinders.filter((c) => c.status !== 'FULL');
    if (unavailableCylinders.length > 0) {
      const serials = unavailableCylinders.map((c) => c.serialNumber).join(', ');
      return res.status(400).json({ error: `Tabung berikut sedang tidak siap sewa (status bukan FULL): ${serials}` });
    }

    // Fetch price lists for rates and deposit
    const priceLists = await prisma.priceList.findMany({
      where: { branchId },
    });

    let subtotal = 0;
    let depositAmount = 0;
    const itemDetails: { cylinderId: string; rentalPrice: number; qty: number }[] = [];

    for (const cyl of cylinders) {
      const p = priceLists.find((pl) => pl.cylinderSize === cyl.size);
      let rate = 30000;
      let dep = 500000;

      if (p) {
        dep = p.depositAmount;
        if (rentalType === 'WEEKLY') rate = p.rentalWeekly;
        else if (rentalType === 'MONTHLY') rate = p.rentalMonthly;
        else rate = p.rentalDaily;
      }

      const itemPrice = rate * duration;
      subtotal += itemPrice;
      depositAmount += dep;

      itemDetails.push({
        cylinderId: cyl.id,
        rentalPrice: itemPrice,
        qty: 1,
      });
    }

    // Process accessories add-ons (Regulator, Troli, Nasal Cannula, etc.)
    const accessoryDetails: { accessoryId: string; price: number; qty: number; isRented: boolean }[] = [];
    if (accessories && Array.isArray(accessories) && accessories.length > 0) {
      const accIds = accessories.map((a: any) => a.accessoryId);
      const dbAccessories = await prisma.accessory.findMany({
        where: { id: { in: accIds } },
      });

      for (const item of accessories) {
        const dbAcc = dbAccessories.find((a) => a.id === item.accessoryId);
        if (dbAcc) {
          const qty = item.qty || 1;
          const isRented = item.isRented !== undefined ? item.isRented : dbAcc.isRentable;
          const priceUnit = isRented ? dbAcc.rentalPrice * duration : dbAcc.salePrice;
          const totalPrice = priceUnit * qty;

          subtotal += totalPrice;
          accessoryDetails.push({
            accessoryId: dbAcc.id,
            price: totalPrice,
            qty,
            isRented,
          });
        }
      }
    }

    const totalAmount = subtotal + parseFloat(deliveryFee) - parseFloat(discount) + depositAmount;

    // Calculate dates
    const startDate = new Date();
    const dueDate = new Date();
    if (rentalType === 'WEEKLY') {
      dueDate.setDate(dueDate.getDate() + 7 * duration);
    } else if (rentalType === 'MONTHLY') {
      dueDate.setMonth(dueDate.getMonth() + 1 * duration);
    } else {
      dueDate.setDate(dueDate.getDate() + 1 * duration);
    }

    // Generate Invoice Number SW-YYYYMMDD-XXXX
    const countToday = await prisma.rental.count({
      where: {
        createdAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      },
    });

    const invoiceNumber = generateDocumentNumber('SW', countToday);

    const numericPaid = parseFloat(paidAmount || 0);
    let pStatus = 'UNPAID';
    if (numericPaid >= totalAmount) {
      pStatus = 'PAID';
    } else if (numericPaid > 0) {
      pStatus = 'PARTIAL';
    }

    // DB Transaction
    const rental = await prisma.$transaction(async (tx) => {
      // 1. Create Rental record
      const newRental = await tx.rental.create({
        data: {
          branchId: branchId!,
          customerId,
          userId: userId!,
          invoiceNumber,
          startDate,
          dueDate,
          rentalType,
          fulfillmentMethod,
          subtotal,
          deliveryFee: actualDeliveryFee,
          discount: parseFloat(discount),
          depositAmount,
          totalAmount,
          paidAmount: numericPaid,
          paymentStatus: pStatus,
          status: 'ACTIVE',
          notes: notes || null,
          rentalItems: {
            create: itemDetails,
          },
          rentalAccessories: accessoryDetails.length > 0 ? {
            create: accessoryDetails,
          } : undefined,
        },
      });

      // 2. Update accessory stock
      for (const accItem of accessoryDetails) {
        await tx.accessory.update({
          where: { id: accItem.accessoryId },
          data: { stock: { decrement: accItem.qty } },
        });
      }

      // 3. Update all rented cylinders status to 'RENTED'
      await tx.cylinder.updateMany({
        where: { id: { in: cylinderIds } },
        data: { status: 'RENTED' },
      });


      // 4. Create initial Payment record if paidAmount > 0
      if (numericPaid > 0) {
        await tx.payment.create({
          data: {
            branchId: branchId!,
            rentalId: newRental.id,
            paymentDate: startDate,
            method: paymentMethod,
            amount: numericPaid,
            referenceNumber: `PY-${invoiceNumber}`,
            notes: 'Pembayaran awal sewa tabung',
          },
        });
      }

      // 5. Create Delivery Order ONLY if fulfillmentMethod is DIKIRIM
      if (isDelivery) {
        const cust = await tx.customer.findUnique({ where: { id: customerId } });
        await tx.deliveryOrder.create({
          data: {
            rentalId: newRental.id,
            orderType: 'DELIVERY',
            address: deliveryAddress || cust?.address || 'Alamat Cabang',
            scheduledAt: startDate,
            status: 'PENDING',
            notes: `Pengantaran sewa tabung untuk invoice #${invoiceNumber}`,
          },
        });
      }


      return newRental;
    });

    return res.status(201).json({
      message: 'Transaksi sewa berhasil dibuat.',
      rentalId: rental.id,
      invoiceNumber: rental.invoiceNumber,
    });
  } catch (error: any) {
    console.error('Create Rental error:', error);
    return res.status(500).json({ error: 'Gagal membuat transaksi sewa.' });
  }
};

export const cancelRental = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const rental = await prisma.rental.findUnique({
      where: { id },
      include: { rentalItems: true },
    });

    if (!rental) return res.status(404).json({ error: 'Transaksi sewa tidak ditemukan.' });

    await prisma.$transaction(async (tx) => {
      await tx.rental.update({
        where: { id },
        data: { status: 'CANCELLED' },
      });

      const cylIds = rental.rentalItems.map((item) => item.cylinderId);
      await tx.cylinder.updateMany({
        where: { id: { in: cylIds } },
        data: { status: 'FULL' },
      });
    });

    return res.json({ message: 'Transaksi sewa berhasil dibatalkan dan status tabung dikembalikan ke FULL.' });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal membatalkan transaksi sewa.' });
  }
};
