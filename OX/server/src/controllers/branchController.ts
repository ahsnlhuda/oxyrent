import { Request, Response } from 'express';
import { prisma } from '../config/db';

export const getBranches = async (req: Request, res: Response) => {
  try {
    const branches = await prisma.branch.findMany({
      include: {
        _count: {
          select: { users: true, customers: true, cylinders: true, rentals: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    return res.json(branches);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data cabang.' });
  }
};

export const createBranch = async (req: Request, res: Response) => {
  try {
    const { name, address, phone, city } = req.body;
    if (!name || !address || !phone || !city) {
      return res.status(400).json({ error: 'Semua kolom cabang wajib diisi.' });
    }

    const branch = await prisma.branch.create({
      data: { name, address, phone, city },
    });

    return res.status(201).json({ message: 'Cabang baru berhasil dibuat.', branch });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal membuat cabang.' });
  }
};

export const deleteBranch = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const count = await prisma.branch.findUnique({
      where: { id },
      include: {
        _count: {
          select: { users: true, customers: true, cylinders: true, rentals: true },
        },
      },
    });

    if (!count) {
      return res.status(404).json({ error: 'Cabang tidak ditemukan.' });
    }

    const totalRecords =
      count._count.users + count._count.customers + count._count.cylinders + count._count.rentals;

    if (totalRecords > 0) {
      return res.status(400).json({
        error: `Cabang "${count.name}" tidak dapat dihapus karena masih terhubung dengan ${count._count.users} user, ${count._count.cylinders} tabung, ${count._count.customers} pelanggan, atau transaksi sewa aktif.`,
      });
    }

    await prisma.branch.delete({ where: { id } });
    return res.json({ message: 'Cabang berhasil dihapus.' });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menghapus cabang.' });
  }
};
