(function () {
  const STORAGE_KEY = 'sooda_theme';
  const saved = localStorage.getItem(STORAGE_KEY) || 'light';

  // ۱) استایل‌های تم تاریک و اصلاحات موبایل
  const style = document.createElement('style');
  style.id = 'sooda-theme-styles';
  style.textContent = `
    body.dark {
      --ink: #eaf4f8;
      --ink-soft: #9cb8cc;
      --bg-a: #071822;
      --bg-b: #0d2433;
      --bg-c: #161f2c;
      --glass-a: 0.14;
      --glass-b: 0.08;
      --shadow-soft: 0 24px 52px -16px rgba(0, 0, 0, 0.55);
      background:
        radial-gradient(900px 520px at 8% 8%, rgba(20, 184, 166, 0.22), transparent 60%),
        radial-gradient(760px 460px at 92% 12%, rgba(56, 189, 248, 0.18), transparent 62%),
        radial-gradient(700px 520px at 50% 88%, rgba(245, 158, 11, 0.12), transparent 65%),
        linear-gradient(135deg, #071822 0%, #0d2433 48%, #161f2c 100%) !important;
    }
    body.dark .glass {
      background: linear-gradient(135deg, rgba(22, 48, 68, 0.58) 0%, rgba(14, 33, 49, 0.45) 50%, rgba(24, 52, 74, 0.52) 100%) !important;
      box-shadow:
        inset 0 1px 2px rgba(255,255,255,0.25),
        inset 0 -1px 2px rgba(255,255,255,0.08),
        inset 0 0 24px rgba(255,255,255,0.05),
        0 24px 52px -16px rgba(0,0,0,0.6) !important;
    }
    body.dark .glass::after {
      background:
        radial-gradient(circle at 10% 8%, rgba(255,255,255,0.22) 0%, transparent 22%),
        radial-gradient(circle at 90% 10%, rgba(255,255,255,0.14) 0%, transparent 20%) !important;
    }
    body.dark thead th {
      background: rgba(12, 30, 44, 0.85) !important;
      color: #9cb8cc !important;
      border-bottom-color: rgba(255,255,255,0.12) !important;
    }
    body.dark tbody tr {
      background: rgba(255,255,255,0.05) !important;
    }
    body.dark tbody tr:hover {
      background: rgba(255,255,255,0.12) !important;
    }
    body.dark tbody td {
      border-color: rgba(255,255,255,0.08) !important;
    }
    body.dark .tab:not(.active),
    body.dark .chip:not(.active),
    body.dark .strat-btn:not(.active),
    body.dark .btn-glass,
    body.dark .tf-btn,
    body.dark .tf-pill:not(.active),
    body.dark .toggle-btn.off {
      background: rgba(255,255,255,0.1) !important;
      color: #cde2ee !important;
    }
    body.dark .tab.active,
    body.dark .strat-btn.active,
    body.dark .tf-btn.active,
    body.dark .tf-pill.active {
      background: #2dd4bf !important;
      color: #06212b !important;
    }
    body.dark input, body.dark select {
      background: rgba(10, 25, 38, 0.65) !important;
      color: #eaf4f8 !important;
      border-color: rgba(255,255,255,0.2) !important;
    }
    body.dark input::placeholder { color: #7d99ad !important; }
    body.dark .drawer, body.dark .modal-glass {
      background: linear-gradient(145deg, rgba(16, 38, 56, 0.92) 0%, rgba(12, 29, 44, 0.94) 100%) !important;
      border-color: rgba(255,255,255,0.18) !important;
      color: #eaf4f8 !important;
    }
    body.dark .drawer-sec, body.dark .metric, body.dark .metric-box,
    body.dark .alert-row, body.dark .leg-item, body.dark .stat-pill, body.dark .alert-item {
      background: rgba(255,255,255,0.08) !important;
      border-color: rgba(255,255,255,0.12) !important;
    }
    body.dark .brand-mark {
      background: rgba(255,255,255,0.14) !important;
    }
    .theme-toggle-btn {
      width: 36px; height: 36px; border-radius: 50%; border: 0; cursor: pointer;
      display: grid; place-items: center; font-size: 1rem;
      background: rgba(255,255,255,0.28); color: var(--ink);
      box-shadow: inset 0 1px 1px rgba(255,255,255,0.7);
      transition: transform 0.2s ease, background 0.2s;
      flex-shrink: 0;
    }
    .theme-toggle-btn:hover { transform: scale(1.06); }
    body.dark .theme-toggle-btn {
      background: rgba(255,255,255,0.14);
      color: #fde68a;
    }
    @media (max-width: 780px) {
      .navbar { padding: 8px 12px !important; gap: 8px !important; }
      .nav-links { display: none !important; }
      .page-head { padding: 18px 0 12px !important; }
      .toolbar { padding: 12px !important; border-radius: 22px !important; }
      .table-shell { border-radius: 22px !important; }
      .glass.chart-card, .glass.panel, .glass.alerts-card { padding: 16px !important; }
    }
  `;
  document.head.appendChild(style);

  function applyTheme(theme) {
    if (theme === 'dark') document.body.classList.add('dark');
    else document.body.classList.remove('dark');
    const btn = document.querySelector('.theme-toggle-btn');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem(STORAGE_KEY, theme);
  }

  function injectToggle() {
    if (document.querySelector('.theme-toggle-btn')) return;
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    const btn = document.createElement('button');
    btn.className = 'theme-toggle-btn';
    btn.type = 'button';
    btn.title = 'تغییر تم تاریک/روشن';
    btn.textContent = (localStorage.getItem(STORAGE_KEY) === 'dark') ? '☀️' : '🌙';
    btn.onclick = () => {
      const isDark = document.body.classList.contains('dark');
      applyTheme(isDark ? 'light' : 'dark');
    };

    navbar.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      applyTheme(saved);
      injectToggle();
    });
  } else {
    applyTheme(saved);
    injectToggle();
  }
})();