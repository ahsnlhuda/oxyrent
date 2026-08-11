#!/bin/bash

# Script deployment otomatis OxyRent Pro API di Server Ubuntu

set -e

echo "🚀 [1/5] Mengunduh & memperbarui dependensi..."
npm install

echo "🔄 [2/5] Generasi Prisma Client..."
npx prisma generate

echo "🗄️ [3/5] Memperbarui skema database (Prisma Push)..."
npx prisma db push

echo "📦 [4/5] Membangun proyek TypeScript (dist/)..."
npm run build

echo "⚡ [5/5] Mengatur & menjalankan PM2..."
if command -v pm2 &> /dev/null
then
    pm2 reload ecosystem.config.js || pm2 start ecosystem.config.js
    pm2 save
    echo "✅ Backend OxyRent Pro API berhasil berjalan di PM2!"
else
    echo "⚠️ PM2 belum terinstall. Install dengan: sudo npm install -g pm2"
fi
