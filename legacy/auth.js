(function () {
  var GUEST_KEY = 'sooda_guest_client_id';
  var CLIENT_KEY = 'sooda_client_id';
  var sb = null;
  var currentUser = null;
  var modalEl = null;
  var mode = 'signup';

  function randomGuestId() {
    return 'c-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function ensureGuestId() {
    var g = localStorage.getItem(GUEST_KEY);
    if (!g) {
      g = localStorage.getItem(CLIENT_KEY);
      if (!g || g.indexOf('c-') !== 0) g = randomGuestId();
      localStorage.setItem(GUEST_KEY, g);
    }
    return g;
  }

  function setActiveClientId(id) {
    localStorage.setItem(CLIENT_KEY, id);
  }

  function loadSupabaseUmd(cb) {
    if (window.supabase && window.supabase.createClient) return cb();
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    s.onload = function () { cb(); };
    s.onerror = function () { console.warn('Supabase UMD load failed'); };
    document.head.appendChild(s);
  }

  function initSupabase() {
    var cfg = window.SOODA_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return null;
    if (!window.supabase || !window.supabase.createClient) return null;
    return window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  }

  function buildModal() {
    if (modalEl) return modalEl;
    var wrap = document.createElement('div');
    wrap.id = 'sooda-auth-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:1300;display:none;align-items:center;justify-content:center;background:rgba(10,25,40,.38);backdrop-filter:blur(6px);padding:16px;';
    wrap.innerHTML =
      '<div style="width:min(420px,96vw);border-radius:28px;padding:24px;background:linear-gradient(145deg,rgba(255,255,255,.9),rgba(230,244,247,.85));border:1px solid rgba(255,255,255,.85);box-shadow:0 30px 70px -20px rgba(10,30,50,.45);font-family:Vazirmatn,Tahoma,sans-serif;color:#14304d;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<h3 id="sooda-auth-title" style="margin:0;font-size:1.08rem;font-weight:900;">ورود به سودا</h3>' +
          '<button id="sooda-auth-close" type="button" style="width:32px;height:32px;border-radius:50%;border:0;cursor:pointer;background:rgba(255,255,255,.6);font-weight:900;">✕</button>' +
        '</div>' +
        '<div id="sooda-auth-reason" style="font-size:.8rem;line-height:1.7;color:#0f5c56;background:rgba(20,184,166,.12);border-radius:12px;padding:8px 10px;margin-bottom:12px;display:none;"></div>' +
        '<div style="display:flex;gap:8px;margin-bottom:14px;">' +
          '<button id="sooda-tab-login" type="button" style="flex:1;padding:9px;border-radius:14px;border:0;cursor:pointer;font-family:inherit;font-weight:700;background:rgba(255,255,255,.45);color:#14304d;">ورود</button>' +
          '<button id="sooda-tab-signup" type="button" style="flex:1;padding:9px;border-radius:14px;border:0;cursor:pointer;font-family:inherit;font-weight:800;background:#14304d;color:#fff;">ثبت‌نام</button>' +
        '</div>' +
        '<form id="sooda-auth-form" style="display:flex;flex-direction:column;gap:10px;">' +
          '<input id="sooda-auth-email" type="email" required placeholder="ایمیل شما" style="font-family:inherit;padding:11px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.65);outline:none;font-size:.9rem;">' +
          '<input id="sooda-auth-pass" type="password" required minlength="6" placeholder="رمز عبور (حداقل ۶ کاراکتر)" style="font-family:inherit;padding:11px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.65);outline:none;font-size:.9rem;">' +
          '<button id="sooda-auth-submit" type="submit" style="margin-top:6px;padding:11px;border-radius:14px;border:0;cursor:pointer;font-family:inherit;font-weight:800;color:#fff;background:linear-gradient(135deg,#0f766e,#14b8a6,#0ea5e9);">ادامه</button>' +
        '</form>' +
        '<div id="sooda-auth-msg" style="min-height:1.4em;font-size:.8rem;margin-top:10px;color:#425e78;"></div>' +
      '</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) closeModal(); });
    wrap.querySelector('#sooda-auth-close').onclick = closeModal;
    modalEl = wrap;
    return wrap;
  }

  function setMode(m) {
    mode = m;
    var w = buildModal();
    w.querySelector('#sooda-auth-title').textContent = m === 'login' ? 'ورود به سودا' : 'ساخت حساب سودا';
    w.querySelector('#sooda-tab-login').style.background = m === 'login' ? '#14304d' : 'rgba(255,255,255,.45)';
    w.querySelector('#sooda-tab-login').style.color = m === 'login' ? '#fff' : '#14304d';
    w.querySelector('#sooda-tab-signup').style.background = m === 'signup' ? '#14304d' : 'rgba(255,255,255,.45)';
    w.querySelector('#sooda-tab-signup').style.color = m === 'signup' ? '#fff' : '#14304d';
    w.querySelector('#sooda-auth-msg').textContent = '';
  }

  function openModal(m, reason) {
    var w = buildModal();
    w.style.display = 'flex';
    setMode(m || 'signup');
    var rEl = w.querySelector('#sooda-auth-reason');
    if (reason) {
      rEl.textContent = reason;
      rEl.style.display = 'block';
    } else {
      rEl.style.display = 'none';
    }
  }

  function closeModal() {
    if (modalEl) modalEl.style.display = 'none';
  }

  function bindModalEvents() {
    var w = buildModal();
    w.querySelector('#sooda-tab-login').onclick = function () { setMode('login'); };
    w.querySelector('#sooda-tab-signup').onclick = function () { setMode('signup'); };
    w.querySelector('#sooda-auth-form').onsubmit = async function (e) {
      e.preventDefault();
      var email = w.querySelector('#sooda-auth-email').value.trim();
      var pass = w.querySelector('#sooda-auth-pass').value;
      var msg = w.querySelector('#sooda-auth-msg');
      msg.textContent = 'لطفاً صبر کنید...';
      if (!sb) { msg.textContent = 'اتصال Supabase برقرار نیست.'; return; }
      var res;
      if (mode === 'signup') {
        res = await sb.auth.signUp({ email: email, password: pass });
      } else {
        res = await sb.auth.signInWithPassword({ email: email, password: pass });
      }
      if (res.error) {
        msg.textContent = 'خطا: ' + res.error.message;
      } else {
        msg.textContent = '✅ موفق! در حال به‌روزرسانی...';
        closeModal();
      }
    };
  }

  async function migrateGuestIfNeeded(userId) {
    var guest = ensureGuestId();
    if (!guest || guest === userId) return;
    try {
      await sb.rpc('migrate_guest_data', { p_guest_id: guest });
    } catch (e) {}
  }

  async function refreshNav() {
    var navbar = document.querySelector('.navbar');
    if (!navbar) return;

    navbar.querySelectorAll('a,button').forEach(function (el) {
      if (el.classList.contains('auth-nav-btn') || el.classList.contains('theme-toggle-btn')) return;
      var t = (el.textContent || '').trim();
      if (t === 'ورود') el.style.display = 'none';
    });

    var btn = navbar.querySelector('.auth-nav-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'auth-nav-btn';
      btn.style.cssText = 'border:0;cursor:pointer;font-family:inherit;font-size:.78rem;font-weight:700;padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.28);color:var(--ink);box-shadow:inset 0 1px 1px rgba(255,255,255,.7);white-space:nowrap;';
      navbar.appendChild(btn);
    }

    if (currentUser) {
      btn.textContent = '👤 ' + (currentUser.email || 'حساب من');
      btn.title = 'خروج از حساب';
      btn.onclick = async function () {
        await sb.auth.signOut();
        var g = ensureGuestId();
        setActiveClientId(g);
        location.reload();
      };
    } else {
      btn.textContent = '👤 ورود / ثبت‌نام';
      btn.title = 'ورود یا ساخت حساب';
      btn.onclick = function () { bindModalEvents(); openModal('login'); };
    }
  }

  async function syncClientIdWithSession() {
    if (!sb) return;
    var guest = ensureGuestId();
    var r = await sb.auth.getSession();
    var session = r && r.data ? r.data.session : null;
    var current = localStorage.getItem(CLIENT_KEY);

    if (session && session.user) {
      currentUser = session.user;
      await migrateGuestIfNeeded(session.user.id);
      if (current !== session.user.id) {
        setActiveClientId(session.user.id);
        location.reload();
      }
    } else {
      currentUser = null;
      if (current !== guest) {
        setActiveClientId(guest);
        location.reload();
      }
    }
  }

  window.soodaAuth = {
    isLoggedIn: function () { return !!currentUser; },
    getUser: function () { return currentUser; },
    requireAuth: function (opts) {
      opts = opts || {};
      if (currentUser) return true;
      bindModalEvents();
      openModal(opts.mode || 'signup', opts.reason || 'برای این کار ابتدا وارد حساب سودا شوید یا ثبت‌نام کنید.');
      return false;
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    ensureGuestId();
    loadSupabaseUmd(function () {
      sb = initSupabase();
      bindModalEvents();
      syncClientIdWithSession().then(refreshNav);
      if (sb) {
        sb.auth.onAuthStateChange(function () {
          syncClientIdWithSession().then(refreshNav);
        });
      }
    });
  });
})();