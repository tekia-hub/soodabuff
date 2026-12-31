# soodabuff — سودا (نسخه جدید)

بازسازی سودا با استک جدید. ریپوی قدیمی (`tekia-hub/sooda`) دست نمی‌خورد و کد قدیمی در `legacy/` فقط برای مرجع است.

## استک

| بخش | انتخاب | توضیح |
|---|---|---|
| بک‌اند | Go (net/http + html/template) + pgx | یک باینری واحد، بدون Node و بدون فریمورک سنگین |
| فرانت‌اند | htmx 4 + hyperstackhtmx 1.7.0 | فایل‌ها pin و vendor شده‌اند (`web/static/vendor/`) |
| دیتابیس | Postgres (پروژه جدید Supabase) | فقط بک‌اند به دیتابیس وصل می‌شود؛ مرورگر supabase-js ندارد |
| میزبانی | GitHub Pages با GitHub Actions | آدرس `https://tekia-hub.github.io/soodabuff/`؛ سرور Go با Docker + Cloudflare Tunnel هم گزینه است |

نکته‌ها:

- **Go به جای Rust** انتخاب شد: کار اصلی این پروژه HTML سمت سرور و چند کوئری ساده است. Go سریع‌تر کامپایل می‌شود و نگهداری آن ساده‌تر است. hyperstackhtmx هم SDK اولش Go است.
- **Supabase می‌ماند، ولی نه مثل قبل**: فقط Postgres و (در گام بعد) Auth. دیگر از supabase-js در مرورگر، REST خودکار Supabase و RLS با شناسه localStorage استفاده نمی‌شود. Go مالک داده است و شناسه کاربر را سمت سرور تعیین می‌کند.
- **hyperstackhtmx** یک کتابخانه تازه است (نسخه 1.7.0). فایل‌های htmx 4 و `htmx-vibe.js` با نسخه ثابت vendor شده‌اند. منطق امنیتی (session، CSRF، دسترسی به داده) در کد خودمان است تا به کتابخانه تازه وابسته نباشد.
- **هشدار درباره hyperstackhtmx:** صفت `hx-action` در hyperstackhtmx با صفت `hx-action` در هسته htmx 4 تداخل دارد. با کلیک روی دکمه، htmx یک درخواست GET به همان عبارت می‌فرستد (مثلاً `/$toggle('menu')` → 404). به همین دلیل `hx-action` در این پروژه استفاده نمی‌شود. `htmx-bolt.js` فعلاً بارگذاری نمی‌شود و منوی موبایل با چند خط JS ساده کار می‌کند. `hx-vibe="ripple"` بدون مشکل کار می‌کند.

## ساختار

```
cmd/sooda/            نقطه شروع سرور
internal/config/      خواندن env و .env
internal/database/    اتصال pgx و اجرای migration
internal/web/         روت‌ها، هدرهای امنیتی، فرم لیست انتظار
migrations/           اسکیمای Postgres + RLS
web/templates/        قالب‌های html/template
web/static/           CSS، JS، فونت Vazirmatn، vendor
legacy/               کد قدیمی (مرجع، ویرایش نمی‌شود)
```

## اجرا

نیاز: Go 1.25 یا بالاتر و یک دیتابیس Postgres.

```bash
cp .env.example .env      # DATABASE_URL را پر کن
go run ./cmd/sooda        # http://localhost:8080
```

Migrationها هنگام بالا آمدن سرور به‌صورت خودکار اجرا می‌شوند (`schema_migrations`).

## دیتابیس

- `0001_init.sql`: جدول‌های `waitlist`، `alerts`، `watchlist_items`، `saved_filters`.
- RLS روی همه جدول‌ها روشن است.
- `waitlist` هیچ policyی برای anon/authenticated ندارد و فقط بک‌اند به آن دسترسی دارد.
- برای `alerts`، `watchlist_items` و `saved_filters` اگر Supabase Auth موجود باشد، policy مالکیت با `auth.uid() = user_id` ساخته می‌شود. بک‌اند با نقش `postgres` وصل می‌شود و `user_id` را از session سمت سرور می‌گذارد.

## GitHub Pages

ورک‌فلو `.github/workflows/pages.yml` با هر push به `main` این کارها را انجام می‌دهد: `go vet`، `go build`، ساخت سایت استاتیک با `cmd/sooda-export` و انتشار روی GitHub Pages.

**محدودیت مهم:** GitHub Pages فقط فایل استاتیک سرو می‌کند. سرور Go و Postgres (Supabase) روی GitHub Pages اجرا نمی‌شوند. بنابراین در نسخه Pages فرم لیست انتظار فقط یک پیام نشان می‌دهد و ایمیل جایی ذخیره نمی‌شود. برای فعال شدن ثبت‌نام یکی از این دو لازم است: اتصال Supabase به‌صورت REST از مرورگر (با کلید anon و RLS) یا اجرای سرور Go روی یک سرور دیگر.

ساخت دستی:

```bash
go run ./cmd/sooda-export -out dist -base /soodabuff
```

## وضعیت

انجام‌شده:

- لندینگ جدید با htmx + hyperstackhtmx (تم روشن/تاریک بدون فلش، بدون داده جعلی)
- فرم لیست انتظار با htmx، اعتبارسنجی ایمیل، محدودیت نرخ و محافظت CSRF
- اسکیمای Postgres با RLS

گام‌های بعدی:

1. ساخت پروژه جدید Supabase و اتصال `DATABASE_URL` (session pooler)
2. ورود/ثبت‌نام با Supabase Auth از طریق Go و session با کوکی HttpOnly
3. انتقال هشدارها، واچ‌لیست و فیلترهای ذخیره‌شده با htmx
4. تابع تلگرام با احراز هویت سمت سرور
5. انتقال دیده‌بان و آزمایشگاه آپشن
6. دیپلوی: صفحه استاتیک روی GitHub Pages انجام شد؛ اتصال دیتابیس برای لیست انتظار در نسخه Pages هنوز لازم است

## دیپلوی (پیش‌نویس)

```bash
docker build -t sooda .
docker run -d --name sooda --env-file .env -p 127.0.0.1:8080:8080 sooda
cloudflared tunnel --url http://127.0.0.1:8080   # یا tunnel با دامنه ثابت
```

در Cloudflare، دامنه را به tunnel وصل می‌کنیم. `ADDR` پیش‌فرض `:8080` است و در `.env` قابل تغییر است.
