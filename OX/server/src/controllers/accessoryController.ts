import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';

export const getAccessories = async (req: AuthRequest, res: Response) => {
  try {
    const { branchId, category, search } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (category) where.category = category as string;
    if (search) {
      where.OR = [
        { name: { contains: search as string } },
        { code: { contains: search as string } },
      ];
    }

    const accessories = await prisma.accessory.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return res.json(accessories);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data alat pendamping.' });
  }
};

export const createAccessory = async (req: AuthRequest, res: Response) => {
  try {
    const { name, code, category, stock, salePrice, rentalPrice, isRentable, branchId } = req.body;
    if (!name || !code) {
      return res.status(400).json({ error: 'Nama dan kode alat pendamping wajib diisi.' });
    }

    const targetBranch = branchId || req.user?.branchId;

    const accessory = await prisma.accessory.create({
      data: {
        branchId: targetBranch!,
        name,
        code,
        category: category || 'alat_pendamping',
        stock: parseInt(stock || 10),
        salePrice: parseFloat(salePrice || 0),
        rentalPrice: parseFloat(rentalPrice || 0),
        isRentable: isRentable !== undefined ? isRentable : true,
      },
    });

    return res.status(201).json({ message: 'Alat pendamping berhasil ditambahkan.', accessory });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menambah alat pendamping.' });
  }
};

export const updateAccessory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, category, stock, salePrice, rentalPrice, isRentable, isActive } = req.body;

    const accessory = await prisma.accessory.update({
      where: { id },
      data: {
        name,
        category,
        stock: stock !== undefined ? parseInt(stock) : undefined,
        salePrice: salePrice !== undefined ? parseFloat(salePrice) : undefined,
        rentalPrice: rentalPrice !== undefined ? parseFloat(rentalPrice) : undefined,
        isRentable,
        isActive,
      },
    });

    return res.json({ message: 'Data alat pendamping berhasil diperbarui.', accessory });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal memperbarui data alat pendamping.' });
  }
};

export const deleteAccessory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.accessory.delete({ where: { id } });
    return res.json({ message: 'Alat pendamping berhasil dihapus.' });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menghapus alat pendamping.' });
  }
};
