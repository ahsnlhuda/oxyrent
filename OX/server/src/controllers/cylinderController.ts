import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';


export const getCylinders = async (req: AuthRequest, res: Response) => {
  try {
    const { search, status, size, type, branchId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (status) where.status = status as string;
    if (size) where.size = size as string;
    if (type) where.type = type as string;

    if (search) {
      where.OR = [
        { serialNumber: { contains: search as string } },
        { qrCode: { contains: search as string } },
        { condition: { contains: search as string } },
        { notes: { contains: search as string } },
      ];
    }

    const cylinders = await prisma.cylinder.findMany({
      where,
      include: {
        branch: { select: { name: true } },
      },
      orderBy: { serialNumber: 'asc' },
    });

    return res.json(cylinders);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data tabung oksigen.' });
  }
};

export const getCylinderBySerialOrQr = async (req: Request, res: Response) => {
  try {
    const { identifier } = req.params;

    const cylinder = await prisma.cylinder.findFirst({
      where: {
        OR: [
          { serialNumber: identifier },
          { qrCode: identifier },
          { qrCode: `QR-${identifier}` },
        ],
      },
      include: {
        branch: true,
        rentalItems: {
          include: {
            rental: {
              include: { customer: true },
            },
          },
          orderBy: { rental: { createdAt: 'desc' } },
          take: 1,
        },
        refillTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!cylinder) {
      return res.status(404).json({ error: 'Tabung oksigen tidak ditemukan.' });
    }

    return res.json(cylinder);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mencari tabung.' });
  }
};

export const createCylinder = async (req: AuthRequest, res: Response) => {
  try {
    const { serialNumber, size, type, status, hydrotestDate, serviceDate, condition, purchaseDate, purchasePrice, notes, branchId } = req.body;

    if (!serialNumber || !size || !type) {
      return res.status(400).json({ error: 'Nomor Seri, Ukuran, dan Jenis Tabung wajib diisi.' });
    }

    const existing = await prisma.cylinder.findUnique({ where: { serialNumber } });
    if (existing) {
      return res.status(400).json({ error: 'Nomor Seri tabung sudah terdaftar.' });
    }

    const targetBranch = branchId || req.user?.branchId;
    const qrCode = `QR-${serialNumber}`;

    const cylinder = await prisma.cylinder.create({
      data: {
        serialNumber,
        qrCode,
        size,
        type: type || 'medis',
        status: status || 'FULL',
        hydrotestDate: hydrotestDate ? new Date(hydrotestDate) : null,
        serviceDate: serviceDate ? new Date(serviceDate) : null,
        condition: condition || 'Bagus',
        purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
        purchasePrice: purchasePrice ? parseFloat(purchasePrice) : null,
        notes: notes || null,
        branchId: targetBranch!,
      },
    });

    return res.status(201).json({ message: 'Tabung berhasil ditambahkan.', cylinder });
  } catch (error: any) {
    console.error('Create Cylinder error:', error);
    return res.status(500).json({ error: 'Gagal menambah data tabung.' });
  }
};

export const updateCylinder = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { serialNumber, size, type, status, hydrotestDate, serviceDate, condition, purchasePrice, notes } = req.body;

    const cylinder = await prisma.cylinder.update({
      where: { id },
      data: {
        serialNumber,
        size,
        type,
        status,
        hydrotestDate: hydrotestDate ? new Date(hydrotestDate) : null,
        serviceDate: serviceDate ? new Date(serviceDate) : null,
        condition,
        purchasePrice: purchasePrice ? parseFloat(purchasePrice) : null,
        notes,
      },
    });

    return res.json({ message: 'Data tabung berhasil diperbarui.', cylinder });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal memperbarui data tabung.' });
  }
};

export const deleteCylinder = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.cylinder.delete({ where: { id } });
    return res.json({ message: 'Tabung berhasil dihapus.' });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menghapus tabung. Pastikan tabung tidak terikat pada riwayat sewa.' });
  }
};
