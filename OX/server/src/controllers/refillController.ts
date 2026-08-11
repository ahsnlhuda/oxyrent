import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';


export const getRefillHistory = async (req: AuthRequest, res: Response) => {
  try {
    const { cylinderId, search, branchId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (cylinderId) where.cylinderId = cylinderId as string;

    if (search) {
      where.OR = [
        { cylinder: { serialNumber: { contains: search as string } } },
        { operatorName: { contains: search as string } },
        { customer: { name: { contains: search as string } } },
      ];
    }

    const refills = await prisma.refillTransaction.findMany({
      where,
      include: {
        cylinder: true,
        customer: true,
        user: { select: { name: true } },
        payments: true,
      },
      orderBy: { refillDate: 'desc' },
    });

    return res.json(refills);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil riwayat isi ulang.' });
  }
};

export const createRefill = async (req: AuthRequest, res: Response) => {
  try {
    const {
      cylinderId,
      customerId,
      pressureBefore = 0,
      pressureAfter = 150,
      refillPrice,
      operatorName,
      paymentMethod = 'CASH',
      notes,
    } = req.body;

    if (!cylinderId || !operatorName) {
      return res.status(400).json({ error: 'Tabung dan Nama Operator Pengisian wajib diisi.' });
    }

    const cylinder = await prisma.cylinder.findUnique({ where: { id: cylinderId } });
    if (!cylinder) return res.status(404).json({ error: 'Tabung tidak ditemukan.' });

    const branchId = req.user?.branchId;

    // Get default price if not specified
    let price = parseFloat(refillPrice);
    if (!price || isNaN(price)) {
      const p = await prisma.priceList.findFirst({
        where: { branchId, cylinderSize: cylinder.size },
      });
      price = p ? p.refillPrice : 45000;
    }

    const refillTx = await prisma.$transaction(async (tx) => {
      // 1. Create Refill Record
      const newRefill = await tx.refillTransaction.create({
        data: {
          branchId: branchId!,
          cylinderId,
          customerId: customerId || null,
          userId: req.user?.userId!,
          refillDate: new Date(),
          pressureBefore: parseFloat(pressureBefore),
          pressureAfter: parseFloat(pressureAfter),
          refillPrice: price,
          operatorName,
          notes: notes || null,
          payments: {
            create: [
              {
                branchId: branchId!,
                paymentDate: new Date(),
                method: paymentMethod,
                amount: price,
                referenceNumber: `RF-${cylinder.serialNumber}`,
                notes: `Isi Ulang Oksigen ${cylinder.size} (${cylinder.serialNumber})`,
              },
            ],
          },
        },
      });

      // 2. Update Cylinder status to FULL
      await tx.cylinder.update({
        where: { id: cylinderId },
        data: {
          status: 'FULL',
          condition: 'Bagus',
        },
      });

      return newRefill;
    });

    return res.status(201).json({
      message: 'Isi ulang oksigen berhasil dicatat dan status tabung kini FULL.',
      refillTransaction: refillTx,
    });
  } catch (error: any) {
    console.error('Create Refill error:', error);
    return res.status(500).json({ error: 'Gagal mencatat transaksi isi ulang.' });
  }
};
