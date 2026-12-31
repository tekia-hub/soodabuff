import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const cfg = window.SOODA_CONFIG || {};
const supabase = (cfg.supabaseUrl && cfg.supabaseAnonKey)
  ? createClient(cfg.supabaseUrl, cfg.supabaseAnonKey)
  : null;

const form = document.getElementById('waitlist-form');
const statusEl = document.getElementById('waitlist-status');
const countEl = document.getElementById('waitlist-count');

function setStatus(text, color = '') {
  if (!statusEl) return;
  statusEl.textContent = text;
  if (color) statusEl.style.color = color;
}

async function loadCount() {
  if (!supabase || !countEl) return;
  const { data, error } = await supabase.rpc('waitlist_count');
  if (error || data == null) return;
  countEl.textContent = `${Number(data).toLocaleString('fa-IR')} نفر تا حالا ثبت‌نام کرده‌اند`;
}
loadCount();

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!supabase) { setStatus('سرویس ثبت‌نام هنوز فعال نشده.', '#9a3412'); return; }
  const email = (new FormData(form).get('email') || '').toString().trim();
  if (!email) return;
  setStatus('در حال ثبت...');
  const { error } = await supabase.from('waitlist').insert({ email });
  if (error) {
    if (error.code === '23505') setStatus('این ایمیل قبلاً ثبت شده بود.', '#9a3412');
    else setStatus('خطا در ثبت. لطفاً دوباره تلاش کن.', '#dc2626');
  } else {
    form.reset();
    setStatus('ثبت شد! به‌زودی خبرهای خوبی می‌شنوی.', '#0f766e');
    loadCount();
  }
});