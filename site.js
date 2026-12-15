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

  // Profile pictures live in the "profile pictures" folder (1:1 crops). Only those paths are accepted.
  var PFP_RE = /^profile pictures\/[A-Za-z0-9_.\-]+\.(jpe?g|png|webp)$/i;
  function avatarSrc(p) { var a = p && p.avatar; return (typeof a === 'string' && PFP_RE.test(a)) ? a : ''; }
  // Older saves used a short emoji; keep showing those, but ignore anything else (e.g. a cut-off path).
  function avatarEmoji(p) {
    var a = p && p.avatar;
    return (typeof a === 'string' && a && !avatarSrc(p) && a.length <= 8 && !/^profile/i.test(a)) ? a : '';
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
      avatar: PFP_RE.test(String(data.avatar || '')) ? String(data.avatar) : '',
      createdAt: old.createdAt || now,
      updatedAt: now
    };
    var ok = write(PROFILE_KEY, JSON.stringify(p));
    refreshNav();
    return ok ? p : null;
  }
  function clearProfile() { var ok = remove(PROFILE_KEY); refreshNav(); return ok; }

  // Small round profile picture in the top-right corner of every page (links to the profile page).
  var corner = null;
  var SILHOUETTE = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">' +
    '<circle cx="12" cy="9" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" fill="currentColor"/></svg>';

  function ensureCorner() {
    if (corner && document.body.contains(corner)) return corner;
    corner = document.createElement('a');
    corner.className = 'pd-corner';
    corner.href = 'purrdeviceacc.html';
    var bar = document.querySelector('.datebar');
    if (bar) { bar.appendChild(corner); }
    else { corner.className += ' pd-corner-fixed'; document.body.appendChild(corner); }
    return corner;
  }

  function renderCorner() {
    var c = ensureCorner();
    var p = getProfile();
    var label = (p && p.name) ? ('Your PurrDeviceAcc profile: ' + p.name) : 'PurrDeviceAcc profile';
    c.setAttribute('aria-label', label);
    c.title = label;
    while (c.firstChild) c.removeChild(c.firstChild);
    var av = document.createElement('span');
    av.className = 'pd-corner-av';
    var src = avatarSrc(p), emoji = avatarEmoji(p);
    if (src) {
      var img = document.createElement('img');
      img.alt = '';
      img.onerror = function () { av.innerHTML = SILHOUETTE; };   // missing file -> neutral icon
      img.src = encodeURI(src);
      av.appendChild(img);
    } else if (emoji) {
      av.textContent = emoji;
    } else {
      av.innerHTML = SILHOUETTE;
    }
    c.appendChild(av);
  }

  function refreshNav() {
    var link = document.querySelector('.mast-nav a[href$="purrdeviceacc.html"]');
    var p = getProfile();
    if (link) link.textContent = (p && p.name) ? p.name.slice(0, 14) : 'PurrDeviceAcc';
    if (document.body) renderCorner();
  }

  window.PurrDeviceAcc = {
    storageWorks: storageWorks, getProfile: getProfile, saveProfile: saveProfile, clearProfile: clearProfile,
    getTheme: getTheme, setTheme: setTheme, refreshNav: refreshNav, avatarSrc: avatarSrc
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
