# HujjatPro

HujjatPro sakkiz bo‘limli o‘quv-uslubiy hujjatlarni brauzerda yaratish va bitta tahrirlanadigan DOCX faylga birlashtirish uchun yaratilgan. Interfeys o‘zbek tilida.

## Kompyuterda ishlatish

1. Arxivni oching. `dist` papkasidagi `index.html` faylini zamonaviy brauzerda oching. Bu faylni alohida ko‘chirib ishlatish ham mumkin. Internet va server talab qilinmaydi.
2. **Yangi hujjat** tugmasini bosing. Sakkiz bo‘lim bo‘sh holda ochiladi.
3. Bo‘lim matnini yozing yoki **Hujjat qo‘shish** orqali joriy bo‘limga tayyor DOCX shablonini yuklang. Bir bo‘limga bir nechta fayl qo‘shish mumkin.
4. Formatlash paneli orqali sarlavha, shrift, o‘lcham, rang, tekislash va qator oralig‘ini tanlang. Ro‘yxat, jadval, rasm va havola qo‘shish mumkin.
5. **Ko‘rib chiqish** oynasida bo‘limlarni vertikal aylantiring. **DOCX yuklab olish** barcha qismlar va matn formatlarini bitta Word fayliga yozadi.

Import har bir fayldan matn, jadvallar va odatiy rasmlarni oladi. Matn hamda jadval kataklarini tahrirlash mumkin. Fayl hajmi 10 MB gacha. Word’dagi asl sahifalash, shriftlar, murakkab jadvallar va boshqa bezaklar to‘liq ko‘chirilmaydi.

Har bir qism yangi A4 sahifadan boshlanadi. Ko‘rish oynasidagi raqam qism tartibini ko‘rsatadi. Brauzerda uzun bo‘lim bir butun ko‘rinadi. Word uzun matnni kerakli miqdordagi sahifalarga bo‘ladi.

**Asosiy sahifa** saqlangan qoralamalarni betligi bilan ko‘rsatadi. Kartochka hujjatni muharrirda ochadi. **Tayyor shablonlar** javonidagi sakkizta DOCX faylni alohida yuklab olish mumkin.

**Me’yoriy hujjatlar** bo‘limiga portaldan yuklab olgan PDF yoki DOCX fayllaringizni qo‘lda qo‘shing. PDFning birinchi sahifasi va DOCX tarkibining boshi A4 portret kartochkada ko‘rinadi. Javon shu brauzerda saqlanadi.

## Sinov versiyasi

[Sinov saytini](https://hujjatpro-test.vercel.app/) akkauntsiz ochish mumkin. Vercel `test` tarmog‘idagi har bir yangi commitni shu manzilga avtomatik joylaydi. Build tugagach sahifani yangilang.

`main` tarmog‘i [asosiy saytga](https://hujjatpro.vercel.app/) ulanadi. Sinov va asosiy saytdagi qoralamalar har bir manzil uchun brauzerda alohida saqlanadi.

[Loyiha tanlash](https://hujjatpro-test.vercel.app/#loyiha) sahifasida baza, ta’lim shakli, o‘quv yili, ta’lim tizimi, fan toifasi, dars turi va jami soat tanlanadi. Parametrlar PDF sinov namunasida aks etadi. **Hujjat yaratish** tugmasi sakkiz bo‘limli qoralamani muharrirda ochadi. Qavs ichidagi maydonlarni to‘ldirib, qoralamani DOCXga yuklab olish mumkin. Rasmiy dasturlar uchun sahifada `edu.profedu.uz` havolasi bor.

## Django backend

Django loyihasi muharrirning qoralama ma’lumotlarini va yuklangan PDF yoki DOCX fayllarni hisob egasiga bog‘lab saqlaydi. Hisob bilan kirganda serverdagi javon ochiladi. Mehmon rejimi avvalgidek shu brauzerdagi qoralamalarni ochadi. PDF namunasini tayyorlash va DOCX eksporti brauzerda bajariladi.

Mahalliy test uchun Python 3.12 va Node.js 22.13 yoki yangiroq versiya kerak. Quyidagi buyruqlar mavjud SQLite bazasidagi test superuseriga avtomatik tarzda yangi parol yozmaydi.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
npm ci
npm run build
python manage.py migrate
HUJJATPRO_TEST_ADMIN_PASSWORD=root python manage.py bootstrap_test_admin
python manage.py runserver 127.0.0.1:3000
```

[Mahalliy Django admin](http://localhost:3000/admin/) uchun foydalanuvchi nomi `admin`, test paroli `root`. [Muharrir](http://localhost:3000/) ham shu serverda ishlaydi. Test SQLite fayli `.local/db.sqlite3` da turadi.

Vercel test loyihasida to‘liq backendni yoqish uchun doimiy PostgreSQL `DATABASE_URL` va `DJANGO_SECRET_KEY` muhit o‘zgaruvchilarini sozlang. Vercel build migratsiyalarni bajaradi. Hosted admin uchun Django `createsuperuser` buyrug‘ini shu bazaga ulangan holda ishlating. Mahalliy test superuserini yaratish buyrug‘i Vercel’da ishlamaydi. Vercel Functions so‘rov va javob hajmi chegaralari katta fayllarga ham tatbiq etiladi.

Backend sinovlari uchun `python manage.py test workspace_api` buyrug‘ini ishlating.

## Qoralamalar

O‘zgarishlar shu brauzerning mahalliy xotirasida saqlanadi. Eski olti qismli qoralamalar **Hujjatlarim** bo‘limidan ochiladi. Boshqa brauzer, boshqa manzil yoki boshqa fayl yo‘lida qoralamalar ko‘rinmasligi mumkin. Maxfiy oynadan chiqish yoki brauzer xotirasini tozalash qoralamalarni o‘chirishi mumkin. Muhim hujjatlarni DOCX shaklida alohida saqlang.

## Dasturchi uchun

Manba kodini tahrirlash va yig‘ish uchun Node.js 22.13 yoki yangiroq versiya hamda npm kerak. Asosiy papkada quyidagi buyruqlarni ishlating.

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

Mustaqil HTML fayli Django serverisiz ham brauzer xotirasi bilan ishlaydi.
