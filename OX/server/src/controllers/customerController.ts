import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';


export const getCustomers = async (req: AuthRequest, res: Response) => {
  try {
    const { search, branchId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (search) {
      where.OR = [
        { name: { contains: search as string } },
        { phone: { contains: search as string } },
        { nik: { contains: search as string } },
        { city: { contains: search as string } },
      ];
    }

    const customers = await prisma.customer.findMany({
      where,
      include: {
        rentals: {
          where: { status: 'ACTIVE' },
          select: { id: true, invoiceNumber: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(customers);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data pelanggan.' });
  }
};

export const getCustomerById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        rentals: {
          include: { rentalItems: { include: { cylinder: true } } },
          orderBy: { createdAt: 'desc' },
        },
        refillTransactions: {
          include: { cylinder: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!customer) return res.status(404).json({ error: 'Pelanggan tidak ditemukan.' });

    return res.json(customer);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal rincian pelanggan.' });
  }
};

export const createCustomer = async (req: AuthRequest, res: Response) => {
  try {
    const { name, nik, phone, address, district, city, notes, branchId } = req.body;

    if (!name || !phone || !address) {
      return res.status(400).json({ error: 'Nama, No HP WhatsApp, dan Alamat wajib diisi.' });
    }

    const targetBranch = branchId || req.user?.branchId;

    const customer = await prisma.customer.create({
      data: {
        name,
        nik: nik || null,
        phone,
        address,
        district: district || 'Kota',
        city: city || 'Jakarta',
        notes: notes || null,
        branchId: targetBranch!,
      },
    });

    return res.status(201).json({ message: 'Pelanggan berhasil ditambahkan.', customer });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menambah pelanggan.' });
  }
};

export const updateCustomer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, nik, phone, address, district, city, notes, isActive } = req.body;

    const customer = await prisma.customer.update({
      where: { id },
      data: {
        name,
        nik: nik || null,
        phone,
        address,
        district,
        city,
        notes,
        isActive,
      },
    });

    return res.json({ message: 'Data pelanggan berhasil diperbarui.', customer });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal memperbarui pelanggan.' });
  }
};

export const deleteCustomer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.customer.delete({ where: { id } });
    return res.json({ message: 'Pelanggan berhasil dihapus.' });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menghapus pelanggan. Pastikan tidak ada riwayat transaksi aktif.' });
  }
};
