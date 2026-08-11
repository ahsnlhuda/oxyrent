export const formatWhatsAppPhone = (phone: string): string => {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.substring(1);
  }
  return cleaned;
};

export const generateWhatsAppLink = (phone: string, message: string): string => {
  const formattedPhone = formatWhatsAppPhone(phone);
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
};

export const WhatsAppTemplates = {
  invoice: (customerName: string, invoiceNumber: string, totalAmount: number, dueDate: string) => {
    const formattedTotal = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(totalAmount);
    return `Halo *${customerName}*,\n\nTerima kasih telah menyewa tabung oksigen di *OxyRent Pro*.\n\n📄 *Invoice*: #${invoiceNumber}\n💰 *Total*: ${formattedTotal}\n📅 *Jatuh Tempo*: ${dueDate}\n\nHarap simpan bukti sewa ini. Jika ada kendala, hubungi customer service kami.\n\nSalam sehat,\n*OxyRent Pro Team*`;
  },

  reminderH1: (customerName: string, invoiceNumber: string, dueDate: string) => {
    return `Pengingat Jatuh Tempo Sewa Tabung Oksigen 🔔\n\nHalo *${customerName}*,\n\nKami menginformasikan bahwa sewa tabung oksigen dengan Nomor Invoice *#${invoiceNumber}* akan *JATUH TEMPO BESOK* (${dueDate}).\n\nSilakan konfirmasi jika ingin melakukan pengembalian tabung atau perpanjangan sewa.\n\nTerima kasih,\n*OxyRent Pro*`;
  },

  overdue: (customerName: string, invoiceNumber: string, dueDate: string, lateDays: number) => {
    return `⚠️ *PERINGATAN KETERLAMBATAN SEWA TABUNG OKSIGEN*\n\nHalo *${customerName}*,\n\nSewa tabung oksigen Invoice *#${invoiceNumber}* telah melewati batas jatuh tempo (${dueDate}) selama *${lateDays} hari*.\n\nDenda keterlambatan berlaku Rp 30.000 / hari. Mohon segera mengembalikan tabung atau menghubungi admin untuk pelunasan perpanjangan.\n\nTerima kasih,\n*OxyRent Pro*`;
  },

  refillCompleted: (customerName: string, serialNumber: string, size: string, pressure: number) => {
    return `✅ *ISI ULANG OKSIGEN SELESAI*\n\nHalo *${customerName}*,\n\nTabung Oksigen Medis ukuran *${size}* (No. Seri: *${serialNumber}*) telah selesai diisi ulang dengan tekanan *${pressure} Bar*.\n\nTabung dapat diambil di outlet kami atau dikirimkan via kurir.\n\nTerima kasih,\n*OxyRent Pro*`;
  },

  returnConfirmation: (customerName: string, invoiceNumber: string, depositRefund: number) => {
    const formattedRefund = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(depositRefund);
    return `✅ *KONFIRMASI PENGEMBALIAN TABUNG*\n\nHalo *${customerName}*,\n\nTabung oksigen sewa Invoice *#${invoiceNumber}* telah kami terima kembali dalam kondisi baik.\n\n💰 *Pengembalian Deposit*: ${formattedRefund}\n\nTerima kasih telah mempercayai *OxyRent Pro* untuk kebutuhan oksigen Anda. Stay healthy!`;
  },
};
