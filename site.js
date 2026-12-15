/* PurrFact shared script: dark mode + PurrDeviceAcc (device-only profile).
   Everything is stored in this browser's localStorage. Nothing is sent anywhere
   and nothing syncs to other devices. */
(function () {
  var THEME_KEY = 'purrfact_theme';            // 'light' | 'dark' | (missing = match device)
  var PROFILE_KEY = 'purrdeviceacc_profile';   // JSON: { name, bio, avatar, createdAt, updatedAt }
  var root = document.documentElement;

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function remove(k) { try { localStorage.removeItem(k); return true; } catch (e) { return false; } }
  function storageWorks() {
    try { var t = '__pd_test'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return true; } catch (e) { return false; }
  }

  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function getTheme() { var t = read(THEME_KEY); return (t === 'light' || t === 'dark') ? t : 'system'; }
  function effective() { var t = getTheme(); return t === 'system' ? (mq && mq.matches ? 'dark' : 'light') : t; }
  function applyTheme() { root.setAttribute('data-theme', effective()); syncToggle(); }
  function setTheme(t) { if (t === 'light' || t === 'dark') write(THEME_KEY, t); else remove(THEME_KEY); applyTheme(); }

  var btn = null;
  function syncToggle() {
    if (!btn) return;
    var dark = effective() === 'dark';
    btn.textContent = dark ? '\u2600' : '\u263E';
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.title = dark ? 'Light mode' : 'Dark mode';
  }

  function getProfile() {
    var raw = read(PROFILE_KEY);
    if (!raw) return null;
    try { var p = JSON.parse(raw); return (p && typeof p === 'object') ? p : null; } catch (e) { return null; }
  }
  function saveProfile(data) {
    var old = getProfile() || {};
    var now = new Date().toISOString();
    var p = {
      name: String(data.name || '').trim().slice(0, 30),
      bio: String(data.bio || '').trim().slice(0, 160),
      avatar: String(data.avatar || '').slice(0, 8),
      createdAt: old.createdAt || now,
      updatedAt: now
    };
    var ok = write(PROFILE_KEY, JSON.stringify(p));
    refreshNav();
    return ok ? p : null;
  }
  function clearProfile() { var ok = remove(PROFILE_KEY); refreshNav(); return ok; }

  function refreshNav() {
    var link = document.querySelector('.mast-nav a[href$="purrdeviceacc.html"]');
    if (!link) return;
    var p = getProfile();
    link.textContent = (p && (p.name || p.avatar)) ? ((p.avatar ? p.avatar + ' ' : '') + (p.name ? p.name.slice(0, 14) : 'PurrDeviceAcc')) : 'PurrDeviceAcc';
  }

  window.PurrDeviceAcc = {
    storageWorks: storageWorks, getProfile: getProfile, saveProfile: saveProfile, clearProfile: clearProfile,
    getTheme: getTheme, setTheme: setTheme, refreshNav: refreshNav
  };

  applyTheme();                                  // runs in <head>, before first paint
  if (mq) { var onChange = function () { if (getTheme() === 'system') applyTheme(); };
            if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange); }

  document.addEventListener('DOMContentLoaded', function () {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pd-theme-toggle';
    btn.addEventListener('click', function () { setTheme(effective() === 'dark' ? 'light' : 'dark'); });
    document.body.appendChild(btn);
    syncToggle();
    refreshNav();
  });
  window.addEventListener('storage', function (e) {          // keep other open tabs in sync
    if (e.key === THEME_KEY) applyTheme();
    if (e.key === PROFILE_KEY) refreshNav();
  });
})();
