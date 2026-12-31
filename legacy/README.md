# سودا — Sooda

پلتفرم تحلیل و پایش بازار سرمایه ایران با طراحی شیشه‌ای شفاف (Glassmorphism).

## صفحات
- index.html — لندینگ‌پیج و لیست انتظار
- dideban.html — دیده‌بان یکپارچه (آپشن، سهام، صندوق، کالا) + چارت، تابلوخوانی، زنجیره آپشن، فیلترساز و هشدار
- options-lab.html — آزمایشگاه استراتژی آپشن (بلک-شولز، یونانی‌ها، نمودار سود/زیان)
- alerts.html — مرکز هشدارها و تست اتصال تلگرام
- design-system.html — سیستم طراحی شیشه‌ای
- live-cover-obs.html — کاور پخش زنده برای OBS

## فایل‌های مشترک
- theme.js — تم تاریک/روشن و بهینه‌سازی موبایل
- favicon.svg — لوگوی برداری سودا
- build.js و config.js.template — تزریق env در Vercel
- vercel.json — تنظیمات دیپلوی

## جداول Supabase
- waitlist
- watchlist_items
- alerts
- saved_filters

## Edge Function
- telegram-alert (نیازمند TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID)

## متغیرهای Vercel
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY

## سلب مسئولیت
داده‌های MVP نمونه ساختاری هستند و توصیه خرید/فروش نیستند.
