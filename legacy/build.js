const fs = require('fs');
const tpl = fs.readFileSync('config.js.template', 'utf8');
const out = tpl
  .replace(/\{\{SUPABASE_URL\}\}/g, process.env.NEXT_PUBLIC_SUPABASE_URL || '')
  .replace(/\{\{SUPABASE_ANON_KEY\}\}/g, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '');
fs.writeFileSync('config.js', out);
console.log('config.js built', { url: !!process.env.NEXT_PUBLIC_SUPABASE_URL, key: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY });