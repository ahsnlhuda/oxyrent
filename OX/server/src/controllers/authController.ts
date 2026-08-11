import { Request, Response } from 'express';
import { prisma } from '../config/db';

import bcrypt from 'bcryptjs';
import { generateToken } from '../config/jwt';
import { AuthRequest } from '../middleware/authMiddleware';


export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan password harus diisi.' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true, branch: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Email atau password tidak sesuai.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Email atau password tidak sesuai.' });
    }

    const token = generateToken({
      userId: user.id,
      role: user.role.name,
      branchId: user.branchId,
      email: user.email,
    });

    return res.json({
      message: 'Login berhasil',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role.name,
        roleDescription: user.role.description,
        branchId: user.branchId,
        branchName: user.branch.name,
      },
    });
  } catch (error: any) {
    console.error('Login Error:', error);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server saat login.' });
  }
};

export const quickLogin = async (req: Request, res: Response) => {
  try {
    const { roleName } = req.body;
    
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) {
      return res.status(404).json({ error: 'Role tidak ditemukan.' });
    }

    const user = await prisma.user.findFirst({
      where: { roleId: role.id, isActive: true },
      include: { role: true, branch: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User demo untuk role ini tidak ditemukan.' });
    }

    const token = generateToken({
      userId: user.id,
      role: user.role.name,
      branchId: user.branchId,
      email: user.email,
    });

    return res.json({
      message: `Quick login sebagai ${user.role.name} berhasil`,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role.name,
        roleDescription: user.role.description,
        branchId: user.branchId,
        branchName: user.branch.name,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Tidak diautentikasi.' });

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: { role: true, branch: true },
    });

    if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });

    return res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role.name,
      roleDescription: user.role.description,
      branchId: user.branchId,
      branchName: user.branch.name,
    });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data user.' });
  }
};
