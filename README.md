# soodabuff — سودا (نسخه جدید)

این ریپو فقط برای بازسازی سودا با استک جدید است. ریپوی قدیمی (`tekia-hub/sooda`) دست نمی‌خورد.

## ساختار

- `legacy/` — کد نسخه قدیمی (HTML/JS + Supabase JS) فقط برای مرجع. اینجا را ویرایش نمی‌کنیم.
- `cmd/` و `internal/` — بک‌اند Go (در حال ساخت).
- `web/` — قالب‌های HTML، فایل‌های استاتیک، htmx و hyperstackhtmx.
- `migrations/` — اسکیمای Postgres.

## استک

- **Go** (net/http + html/template) — بک‌اند و رندر HTML سمت سرور
- **htmx 4** + **hyperstackhtmx 1.7.0** (فایل‌ها pin و vendor می‌شوند)
- **Postgres** (پروژه جدید Supabase)
- **Cloudflare** برای دامنه، CDN و Tunnel

## اجرا

```bash
cp .env.example .env
go run ./cmd/sooda
```
