# HujjatPro

HujjatPro sakkiz bo‘limli o‘quv-uslubiy hujjatlarni brauzerda yaratish va bitta tahrirlanadigan DOCX faylga birlashtirish uchun yaratilgan. Interfeys o‘zbek tilida.

## Kompyuterda ishlatish

1. Arxivni oching. `dist` papkasidagi `index.html` faylini zamonaviy brauzerda oching. Bu faylni alohida ko‘chirib ishlatish ham mumkin. Internet va server talab qilinmaydi.
2. **Yangi hujjat** tugmasini bosing. Sakkiz bo‘lim bo‘sh holda ochiladi.
3. Bo‘lim matnini yozing yoki **Hujjat qo‘shish** orqali joriy bo‘limga tayyor DOCX shablonini yuklang. Bir bo‘limga bir nechta fayl qo‘shish mumkin.
4. **Ko‘rib chiqish** orqali hujjatni tekshiring. **DOCX yuklab olish** tugmasi barcha qismlarni bitta Word fayliga yozadi.

Import har bir fayldan matn, jadvallar va odatiy rasmlarni oladi. Matn hamda jadval kataklarini tahrirlash mumkin. Fayl hajmi 10 MB gacha. Word’dagi asl sahifalash, shriftlar, murakkab jadvallar va boshqa bezaklar to‘liq ko‘chirilmaydi.

Har bir qism yangi A4 sahifadan boshlanadi. Ko‘rish oynasidagi raqam qism tartibini ko‘rsatadi. Uzun matnni shu oynada aylantirib o‘qish mumkin. Word matnni kerakli miqdordagi sahifalarga bo‘ladi.

## Qoralamalar

O‘zgarishlar shu brauzerning mahalliy xotirasida saqlanadi. Eski olti qismli qoralamalar **Hujjatlarim** bo‘limidan ochiladi. Boshqa brauzer, boshqa manzil yoki boshqa fayl yo‘lida qoralamalar ko‘rinmasligi mumkin. Maxfiy oynadan chiqish yoki brauzer xotirasini tozalash qoralamalarni o‘chirishi mumkin. Muhim hujjatlarni DOCX shaklida alohida saqlang.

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

- `src/coursepack.js` sakkiz bo‘limning tarkibini boshqaradi.
- `src/importDocx.js` Word shablonidan matn, jadvallar va rasmlarni ajratadi.
- `src/library.js` brauzer xotirasida qoralamalarni saqlaydi.
- `src/templates.js` avvalgi olti qismli qoralamalarni qo‘llab-quvvatlaydi.
- `src/main.jsx`, `src/Editor.jsx` va `src/Dialogs.jsx` tahrirlash va qoralamalar bilan ishlash uchun xizmat qiladi.
- `src/Preview.jsx`, `src/cover.js` va `src/landscape.js` hujjat ko‘rinishi hamda muqova rasmini tayyorlaydi.
- `src/export.js` Word hujjatini brauzerning o‘zida yaratadi.
- `dist/index.html` tarqatishga tayyor fayl. Unda kerakli shrift, belgilar, kutubxonalar va ularning litsenziyalari bor.

Hozirgi versiyada backend yoki tashqi API ishlatilmaydi.
