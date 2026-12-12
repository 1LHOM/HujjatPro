# HujjatPro

HujjatPro olti qismli hujjatlarni brauzerda to‘ldirish va bitta tahrirlanadigan DOCX faylga birlashtirish uchun yaratilgan. Interfeys o‘zbek tilida.

## Kompyuterda ishlatish

1. Arxivni oching. `dist` papkasidagi `index.html` faylini zamonaviy brauzerda oching. Bu faylni alohida ko‘chirib ishlatish ham mumkin. Internet va server talab qilinmaydi.
2. **Yangi hujjat** tugmasini bosing. Loyiha hisoboti, kurs ishi yoki amaliyot hisobotini tanlang.
3. Muqovadagi ma’lumotlarni va keyingi besh qismni to‘ldiring. Qizil yulduzchali maydonlar to‘ldirilsa, qism tayyor deb belgilanadi.
4. **Ko‘rib chiqish** orqali hujjatni tekshiring. **DOCX yuklab olish** tugmasi barcha qismlarni bitta Word fayliga yozadi.

Har bir qism yangi A4 sahifadan boshlanadi. Ko‘rish oynasidagi raqam qism tartibini ko‘rsatadi. Uzun matnni shu oynada aylantirib o‘qish mumkin. Word matnni kerakli miqdordagi sahifalarga bo‘ladi.

## Qoralamalar

O‘zgarishlar shu brauzerning mahalliy xotirasida saqlanadi. Boshqa brauzer, boshqa manzil yoki boshqa fayl yo‘lida qoralamalar ko‘rinmasligi mumkin. Maxfiy oynadan chiqish yoki brauzer xotirasini tozalash qoralamalarni o‘chirishi mumkin. Muhim hujjatlarni DOCX shaklida alohida saqlang.

## Dasturchi uchun

Manba kodini tahrirlash va yig‘ish uchun Node.js 22.12 yoki yangiroq versiya hamda npm kerak. Asosiy papkada quyidagi buyruqlarni ishlating.

```sh
npm ci
npm run dev
```

Brauzerda [mahalliy muharrirni](http://localhost:3000) oching. Avtomatik sinovlar va bitta HTML faylni yaratish uchun quyidagi buyruqlarni ishlating.

```sh
npm test
npm run build
```

- `src/templates.js` shablonlar, maydonlar, mahalliy saqlash va DOCX uchun ma’lumotlarni tayyorlashni boshqaradi.
- `src/main.jsx`, `src/Editor.jsx` va `src/Dialogs.jsx` tahrirlash va qoralamalar bilan ishlash uchun xizmat qiladi.
- `src/Preview.jsx`, `src/cover.js` va `src/landscape.js` hujjat ko‘rinishi hamda muqova rasmini tayyorlaydi.
- `src/export.js` Word hujjatini brauzerning o‘zida yaratadi.
- `dist/index.html` tarqatishga tayyor fayl. Unda kerakli shrift, belgilar, kutubxonalar va ularning litsenziyalari bor.

Hozirgi versiyada backend yoki tashqi API ishlatilmaydi.
