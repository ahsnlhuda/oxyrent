import { Request, Response } from 'express';

export const getSettings = async (req: Request, res: Response) => {
  return res.json({
    businessName: 'OxyRent Pro - Penyewaan Oksigen Medis',
    tagline: 'Layanan Oksigen Medis & Industri Terpercaya 24/7',
    address: 'Jl. Raya Pasar Minggu No. 45, Jakarta Selatan',
    phone: '021-79182345',
    whatsapp: '081298765432',
    email: 'info@oxyrent.id',
    footerText: 'Terima kasih atas kepercayaan Anda menggunakan layanan OxyRent Pro.',
    waApiProvider: 'Fonnte / Wablas Placeholder',
    waApiKey: '********',
    waTemplates: {
      invoice: 'Halo {customer_name}, terima kasih telah menyewa tabung oksigen di OxyRent Pro. Invoice #{invoice_number} total Rp {total_amount}. Due date: {due_date}. Detail: {invoice_link}',
      reminderH1: 'Pengingat H-1: Halo {customer_name}, sewa tabung #{invoice_number} akan jatuh tempo esok hari ({due_date}). Harap konfirmasi pengembalian atau perpanjangan.',
      overdue: 'PERINGATAN: Halo {customer_name}, sewa tabung #{invoice_number} telah melewati jatuh tempo ({due_date}). Denda keterlambatan berlaku Rp 30.000/hari.',
      refillCompleted: 'Oksigen Selesai Diisi! Halo {customer_name}, tabung #{serial_number} milik Anda telah selesai diisi ulang (Tekanan: {pressure} Bar). Silakan diambil.',
    },
  });
};

export const updateSettings = async (req: Request, res: Response) => {
  return res.json({ message: 'Pengaturan profil usaha dan WhatsApp API berhasil diperbarui.' });
};
