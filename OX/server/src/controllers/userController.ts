import { Request, Response } from 'express';
import { prisma } from '../config/db';
import bcrypt from 'bcryptjs';


export const getUsers = async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      include: {
        role: true,
        branch: { select: { id: true, name: true } },
      },
      orderBy: { name: 'asc' },
    });

    const formattedUsers = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role.name,
      roleDescription: u.role.description,
      branchId: u.branchId,
      branchName: u.branch ? u.branch.name : 'Cabang Utama',
      isActive: u.isActive,
      createdAt: u.createdAt,
    }));
    return res.json(formattedUsers);

  } catch (error: any) {
    console.error('getUsers error:', error);
    return res.status(500).json({ error: 'Gagal mengambil data user.' });
  }
};


export const createUser = async (req: Request, res: Response) => {
  try {
    const { name, email, phone, password, roleId, branchId } = req.body;
    if (!name || !email || !password || !roleId || !branchId) {
      return res.status(400).json({ error: 'Semua kolom wajib diisi.' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'Email sudah terdaftar.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || '',
        passwordHash,
        roleId,
        branchId,
      },
      include: { role: true, branch: true },
    });

    return res.status(201).json({ message: 'User berhasil dibuat.', user });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal membuat user.' });
  }
};

export const getRoles = async (req: Request, res: Response) => {
  try {
    const roles = await prisma.role.findMany();
    return res.json(roles);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data role.' });
  }
};
