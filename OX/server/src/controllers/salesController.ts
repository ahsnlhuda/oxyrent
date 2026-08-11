import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';
import { generateDocumentNumber } from '../utils/documentNumber';

// --- PENJUALAN TABUNG KE PELANGGAN (BELI PUTUS) ---

export const getCylinderSales = async (req: AuthRequest, res: Response) => {
  try {
    const { branchId, search } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search as string } },
        { customer: { name: { contains: search as string } } },
      ];
    }

    const sales = await prisma.cylinderSale.findMany({
      where,
      include: {
        customer: true,
        user: { select: { name: true } },
        items: { include: { cylinder: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(sales);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data penjualan tabung.' });
  }
};

export const createCylinderSale = async (req: AuthRequest, res: Response) => {

  try {
    const { customerId, cylinderIds, salePrices, discount = 0, additionalFee = 0, paidAmount, paymentMethod = 'CASH', fulfillmentMethod = 'DIAMBIL_SENDIRI', notes } = req.body;


    if (!customerId || !cylinderIds || !Array.isArray(cylinderIds) || cylinderIds.length === 0) {
      return res.status(400).json({ error: 'Pelanggan dan minimal 1 tabung harus dipilih.' });
    }

    const branchId = req.user?.branchId;
    const userId = req.user?.userId;

    // Verify cylinders
    const cylinders = await prisma.cylinder.findMany({
      where: { id: { in: cylinderIds } },
    });

    if (cylinders.length !== cylinderIds.length) {
      return res.status(400).json({ error: 'Beberapa tabung yang dipilih tidak ditemukan.' });
    }

    const unavailable = cylinders.filter((c) => c.status !== 'FULL');
    if (unavailable.length > 0) {
      const serials = unavailable.map((c) => c.serialNumber).join(', ');
      return res.status(400).json({ error: `Tabung berikut sedang tidak siap jual: ${serials}` });
    }

    let subtotal = 0;
    const itemsData: { cylinderId: string; salePrice: number; qty: number }[] = [];

    cylinders.forEach((cyl, idx) => {
      let price = salePrices && salePrices[cyl.id] ? parseFloat(salePrices[cyl.id]) : 0;
      if (!price || price <= 0) {
        price = cyl.size === '6m3' ? 2500000 : cyl.size === '2m3 font-mono' ? 1200000 : 900000;
      }
      subtotal += price;
      itemsData.push({
        cylinderId: cyl.id,
        salePrice: price,
        qty: 1,
      });
    });

    const totalAmount = subtotal + parseFloat(additionalFee || 0) - parseFloat(discount || 0);
    const numericPaid = parseFloat(paidAmount || totalAmount);

    const countToday = await prisma.cylinderSale.count({
      where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
    });

    const invoiceNumber = generateDocumentNumber('PJ', countToday);

    const sale = await prisma.$transaction(async (tx) => {
      // 1. Create CylinderSale
      const newSale = await tx.cylinderSale.create({
        data: {
          branchId: branchId!,
          customerId,
          userId: userId!,
          invoiceNumber,
          subtotal,
          discount: parseFloat(discount || 0),
          totalAmount,
          paidAmount: numericPaid,
          paymentMethod,
          fulfillmentMethod,
          notes: notes || null,
          items: {
            create: itemsData,
          },
        },
      });


      // 2. Mark cylinders as SOLD
      await tx.cylinder.updateMany({
        where: { id: { in: cylinderIds } },
        data: { status: 'SOLD', condition: 'Terjual (Beli Putus)' },
      });

      // 3. Record Payment
      if (numericPaid > 0) {
        await tx.payment.create({
          data: {
            branchId: branchId!,
            paymentDate: new Date(),
            method: paymentMethod,
            amount: numericPaid,
            referenceNumber: invoiceNumber,
            notes: `Penjualan Tabung Oksigen (Invoice #${invoiceNumber})`,
          },
        });
      }

      return newSale;
    });

    return res.status(201).json({ message: 'Penjualan tabung berhasil dicatat.', sale });
  } catch (error: any) {
    console.error('Create Sale Error:', error);
    return res.status(500).json({ error: 'Gagal mencatat penjualan tabung.' });
  }
};

// --- PENGADAAN TABUNG BARU DARI SUPPLIER ---

export const getCylinderPurchases = async (req: AuthRequest, res: Response) => {
  try {
    const { branchId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const purchases = await prisma.cylinderPurchase.findMany({
      where: targetBranch ? { branchId: targetBranch } : {},
      orderBy: { createdAt: 'desc' },
    });

    return res.json(purchases);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data pengadaan tabung.' });
  }
};

export const createCylinderPurchase = async (req: AuthRequest, res: Response) => {
  try {
    const { supplierName, cylinderSize, cylinderType = 'medis', qty, unitPrice, notes } = req.body;

    if (!supplierName || !cylinderSize || !qty || !unitPrice) {
      return res.status(400).json({ error: 'Supplier, ukuran, jumlah, dan harga satuan wajib diisi.' });
    }

    const branchId = req.user?.branchId;
    const numericQty = parseInt(qty);
    const numericUnitPrice = parseFloat(unitPrice);
    const totalPrice = numericQty * numericUnitPrice;

    const countToday = await prisma.cylinderPurchase.count({
      where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
    });
    const purchaseNumber = generateDocumentNumber('PO', countToday);

    const purchase = await prisma.$transaction(async (tx) => {
      // 1. Create Purchase record
      const newPurchase = await tx.cylinderPurchase.create({
        data: {
          branchId: branchId!,
          purchaseNumber,
          supplierName,
          cylinderSize,
          cylinderType,
          qty: numericQty,
          unitPrice: numericUnitPrice,
          totalPrice,
          notes: notes || null,
        },
      });

      // 2. Auto register new cylinders into stock with status FULL
      const prefix = cylinderType === 'medis' ? 'OXY-MED' : 'OXY-IND';
      const sizeTag = cylinderSize.toUpperCase();
      const timestamp = Date.now().toString().slice(-4);

      for (let i = 1; i <= numericQty; i++) {
        const serialNumber = `${prefix}-${sizeTag}-${timestamp}-${String(i).padStart(3, '0')}`;
        await tx.cylinder.create({
          data: {
            branchId: branchId!,
            serialNumber,
            qrCode: `QR-${serialNumber}`,
            size: cylinderSize,
            type: cylinderType,
            status: 'FULL',
            condition: 'Baru (Gress)',
            purchaseDate: new Date(),
            purchasePrice: numericUnitPrice,
            notes: `Pengadaan Baru #${purchaseNumber} dari ${supplierName}`,
          },
        });
      }

      return newPurchase;
    });

    return res.status(201).json({ message: `${numericQty} tabung baru berhasil ditambahkan ke stok gudang.`, purchase });
  } catch (error: any) {
    console.error('Create Purchase Error:', error);
    return res.status(500).json({ error: 'Gagal mencatat pengadaan tabung.' });
  }
};
