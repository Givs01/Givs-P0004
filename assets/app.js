/*
 * app.js — Energy Assessment Portal (front end)
 * Screens: Sign in · City profile · Energy Consumption profiles (list, data sheet, bulk upload) · Review & submit · Password
 * Security: every piece of user data is inserted with textContent (never innerHTML).
 * Styling: Tailwind classes; component classes (card, input, btn, chip…) live in src/styles.css.
 */
(function () {
  'use strict';
  const S = window.SCHEMA;
  const cfg = window.APP_CONFIG || {};
  const APP = cfg.APP_NAME || 'Energy Assessment Portal';
  const root = document.getElementById('app');

  const state = { user: null, profile: null, facilities: {}, view: 'profile', editing: null, dirty: false, navOpen: false, filter: 'all', page: 1 };

  /* ================= helpers ================= */
  function h(tag, attrs) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : String(v));
    });
    for (let i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) return c.forEach(x => add(el, x));
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }

  const ICONS = {
    menu: 'M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5',
    close: 'M6 18 18 6M6 6l12 12',
    building: 'M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21',
    bolt: 'm3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z',
    badge: 'M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    key: 'M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z',
    logout: 'M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9',
    back: 'M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18',
    plus: 'M12 4.5v15m7.5-7.5h-15',
    upload: 'M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5',
    doc: 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z',
    check: 'm4.5 12.75 6 6 9-13.5',
    alert: 'M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z',
    print: 'M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z',
    sun: 'M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z',
    clock: 'M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    chart: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z',
    lock: 'M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z',
    mail: 'M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75',
    external: 'M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25',
    trash: 'm14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0'
  };
  function icon(name, cls) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.6');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', cls || 'size-5 shrink-0');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('d', ICONS[name]);
    svg.append(path);
    return svg;
  }

  const typeOf = key => S.facilityTypes.find(t => t.key === key);
  const pad2 = n => String(n).padStart(2, '0');
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));
  const inr = n => (typeof n === 'number' && isFinite(n)) ? '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : '–';
  const num = n => (typeof n === 'number' && isFinite(n)) ? n.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : (n === 'NA' ? 'NA' : '–');
  function fmtDate(iso) {
    const d = iso ? new Date(iso) : null;
    if (!d || isNaN(d)) return '';
    return pad2(d.getDate()) + '-' + pad2(d.getMonth() + 1) + '-' + d.getFullYear() + ', ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /** "Last saved on 30-11-2026 at 17:17 by amc_user" — nothing if the stored date is blank or not a real date. */
  function lastSaved(p) {
    const d = p.updated_at ? new Date(p.updated_at) : null;
    if (!d || isNaN(d) || d.getFullYear() < 2000) return null;
    const by = p.updated_by && !/\d{2}:\d{2}:\d{2}/.test(p.updated_by) ? ' by ' + p.updated_by : '';   // skip a timestamp stored in the wrong column
    return h('span', { class: 'text-xs text-slate-500' }, 'Last saved on ' + fmtDate(p.updated_at).replace(', ', ' at ') + by);
  }

  const TOAST = {
    ok: 'pointer-events-auto max-w-xl rounded-xl bg-emerald-700 px-4 py-3 text-sm font-medium text-white shadow-lg',
    error: 'pointer-events-auto max-w-xl rounded-xl bg-red-700 px-4 py-3 text-sm font-medium text-white shadow-lg',
    info: 'pointer-events-auto max-w-xl rounded-xl bg-orange-700 px-4 py-3 text-sm font-medium text-white shadow-lg'   // notices and warnings
  };
  function toast(msg, kind) {
    const box = document.getElementById('toast');
    const t = h('div', { class: TOAST[kind] || TOAST.info, role: 'status' }, msg);
    box.replaceChildren(t);
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.remove(), kind === 'error' ? 8000 : 4500);
  }
  /** Inline form error that is also shown as a toast. */
  function showError(where, msg) {
    if (where) where.textContent = msg || '';
    if (msg) toast(msg, 'error');
  }
  const spinner = cls => h('span', { class: 'inline-block animate-spin rounded-full border-2 border-current border-r-transparent ' + (cls || 'size-4'), 'aria-hidden': 'true' });

  /** Button loading state: spinner + label while a request runs. */
  function busy(btn, on, label) {
    if (!btn) return;
    btn.disabled = on;
    btn.setAttribute('aria-busy', String(on));
    if (on) {
      if (!btn._orig) btn._orig = Array.from(btn.childNodes);
      btn.replaceChildren(spinner(), label || 'Saving…');
    } else if (btn._orig) {
      btn.replaceChildren(...btn._orig);
      btn._orig = null;
    }
  }

  /* Thin progress bar under the header whenever the server is being called (after 200 ms, so quick calls do not flicker). */
  let progressT;
  window.addEventListener('api:activity', ev => {
    const bar = document.getElementById('progress');
    if (!bar) return;
    clearTimeout(progressT);
    if (ev.detail.pending === 0) bar.hidden = true;
    else if (bar.hidden) progressT = setTimeout(() => { bar.hidden = false; }, 200);
  });
  const isLocked = () => !!(state.profile && state.profile.status === 'submitted');
  const countSaved = () => { let c = 0; for (let i = 1; i <= state.profile.connections; i++) if (state.facilities[i]) c++; return c; };
  const linkedTo = key => Object.values(state.facilities).filter(c => (c.facility_types || []).indexOf(key) > -1).length;

  function handleError(e, where) {
    if (e && e.code === 'LOCKED_SUBMITTED' && state.user) {
      Api.call('getProfile').then(pr => { state.profile = pr; state.dirty = false; state.editing = null; renderApp(); }).catch(() => {});
    }
    if (e && e.code === 'AUTH' && state.user) { state.user = null; renderLogin('Your session has ended. Sign in again.'); return; }
    if (e && e.code === 'MUST_CHANGE' && state.user) { renderFirstPassword(); return; }
    toast((e && e.message) || 'Something went wrong.', 'error');
    if (where) where.textContent = (e && e.message) || '';
  }
  window.addEventListener('beforeunload', ev => { if (state.dirty) { ev.preventDefault(); ev.returnValue = ''; } });

  /* Logo: assets/logo.png, then the fallback URL, then a text mark */
  function logo(cls) {
    const srcs = [cfg.LOGO_URL, cfg.LOGO_FALLBACK_URL].filter(Boolean);
    const mark = h('span', { class: 'grid size-10 place-items-center rounded-xl bg-sky-800 text-sm font-bold text-white', 'aria-hidden': 'true' }, 'EA');
    if (!srcs.length) return mark;
    const img = h('img', { class: cls, src: srcs[0], alt: cfg.LOGO_ALT || 'Logo', referrerpolicy: 'no-referrer' });
    let i = 0;
    img.addEventListener('error', () => { i++; if (i < srcs.length) img.src = srcs[i]; else img.replaceWith(mark); });
    return img;
  }

  /* ================= start-up ================= */
  async function boot() {
    if (cfg.BLOCK_FRAMING && window.top !== window.self) {
      document.body.textContent = 'For security, this portal cannot be opened inside another website.';
      return;
    }
    if (!Api.configured) return renderNotConfigured();
    if (Api.hasToken()) {
      renderLoading('Loading your data…');
      try {
        state.user = await Api.call('me');
        if (state.user.must_change) return renderFirstPassword();
        await loadData();
        state.view = landing();
        return renderApp();
      } catch (e) { Api.clearToken(); }
    }
    renderLogin();
  }
  async function loadData() {
    const [profile, list] = await Promise.all([Api.call('getProfile'), Api.call('listConnections')]);
    state.profile = profile;
    state.facilities = {};
    list.forEach(c => { state.facilities[Number(c.seq)] = c; });
  }
  /** A profile saved before the questionnaire changed that lacks an answer it now needs. */
  const needsUpdate = c => !!c && !S.validateFacility(Object.assign({}, c, { solar_installed: savedValue(c, 'solar_installed') })).valid;
  const landing = () => isLocked() ? 'review' : (state.profile.connections > 0 ? 'consumption' : 'profile');

  /* ================= auth screens ================= */
  /** The progress bar sits under the header, so on the sign-in page it spans only the left panel like the header. */
  const progressWidth = auth => { const bar = document.getElementById('progress'); if (bar) bar.classList.toggle('lg:right-1/2', auth); };

  function authLayout(content) {
    state.navOpen = false;
    progressWidth(true);
    root.replaceChildren(header(false, true), footer(true), h('div', { class: 'grid min-h-dvh lg:grid-cols-2' },
      h('aside', { class: 'relative hidden flex-col justify-between overflow-hidden bg-sky-800 px-12 pt-28 pb-[5.5rem] text-white lg:flex' },
        h('span'),
        h('div', { class: 'max-w-md' },
          h('h1', { class: 'text-4xl font-semibold leading-tight tracking-tight' }, 'Energy Assessment of WASH facilities'),
          h('div', { class: 'mt-6 flex flex-wrap gap-2' },
            ['Water supply', 'Sewerage', 'Solid waste'].map(t => h('span', { class: 'rounded-full bg-sky-950/40 px-3 py-1 text-xs font-medium text-sky-50' }, t)))),
        h('div', { class: 'space-y-3' },
          cfg.RESOURCES_URL ? h('a', { class: 'group inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white ring-1 ring-white/15 transition hover:bg-white/15',
            href: cfg.RESOURCES_URL, target: '_blank', rel: 'noopener' },
            'For more resources and research work, visit the CWAS website', icon('external', 'size-4 text-sky-300 transition group-hover:translate-x-0.5')) : null,
          h('p', { class: 'text-xs text-sky-100/60' }, 'For authorised Urban Local Body users only.')),
        h('div', { class: 'pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-sky-600/30 blur-3xl', 'aria-hidden': 'true' })),
      h('main', { class: 'flex flex-col items-center justify-center gap-10 px-4 pt-26 pb-20 sm:px-8 lg:py-10' }, authLogos(), content)));
  }

  /** Sign-in page: partner logos and the main logo, large, above the form (the header shows none here). */
  function authLogos() {
    const partners = (cfg.PARTNER_LOGOS || []).map(l => {
      const img = h('img', { class: (l.bigCls || 'h-14') + ' w-auto max-w-44 object-contain', src: l.src, alt: l.alt, referrerpolicy: 'no-referrer' });
      img.addEventListener('error', () => img.parentNode && img.parentNode.remove());
      return h('span', { class: 'flex items-center border-r border-slate-200 pr-6', title: l.alt }, img);
    });
    return h('div', { class: 'flex flex-wrap items-center justify-center gap-6' },
      partners, h('span', { class: 'flex items-center' }, logo('h-20 w-auto max-w-52 object-contain')));
  }

  function renderNotConfigured() {
    authLayout(h('div', { class: 'w-full max-w-sm' },
      h('h2', { class: 'text-xl font-semibold text-sky-950' }, 'Not connected'),
      h('p', { class: 'mt-2 text-sm text-slate-600' }, 'Set API_URL in config.js to the Apps Script web app URL.')));
  }

  function renderLogin(message, kind) {
    state.navOpen = false;
    if (message) setTimeout(() => toast(message, kind || 'error'));
    const user = h('input', { id: 'u', class: 'input', type: 'text', autocomplete: 'username', maxlength: 40, autocapitalize: 'none', spellcheck: 'false', required: true });
    const pass = h('input', { id: 'p', class: 'input', type: 'password', autocomplete: 'current-password', maxlength: 128, required: true });
    const err = h('p', { class: 'form-error', role: 'alert' }, message || '');
    const btn = h('button', { class: 'btn btn-primary h-11 w-full', type: 'submit' }, 'Sign in');
    const form = h('form', { class: 'w-full max-w-sm', novalidate: true },
      h('h2', { class: 'text-2xl font-semibold tracking-tight text-sky-950' }, 'Sign in'),
      h('p', { class: 'mt-1 text-sm text-slate-500' }, 'Use the account issued to your ULB.'),
      h('div', { class: 'mt-8 space-y-4' },
        h('div', null, h('label', { class: 'label', for: 'u' }, 'Username'), user),
        h('div', null, h('label', { class: 'label', for: 'p' }, 'Password'), pass),
        err, btn),
      supportBox());
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      err.textContent = '';
      if (!user.value.trim() || !pass.value) { showError(err, 'Enter your username and password.'); return; }
      busy(btn, true, 'Signing in…');
      try {
        state.user = await Api.login(user.value.trim(), pass.value);
        pass.value = '';
        if (state.user.must_change) return renderFirstPassword();
        renderLoading('Signing in…');
        await loadData();
        state.view = landing();
        renderApp();
      } catch (e) {
        if (!form.isConnected) { Api.clearToken(); state.user = null; return renderLogin(e.message); }   // failed while loading data
        showError(err, e.message); pass.value = ''; pass.focus(); busy(btn, false);
      }
    });
    authLayout(form);
    user.focus();
  }

  /** First sign-in with the default password: the city must set its own before it can use the portal. */
  function renderFirstPassword() {
    state.navOpen = false;
    const mk = (id, label) => {
      const input = h('input', { id, class: 'input', type: 'password', autocomplete: 'new-password', maxlength: 128, required: true });
      return { input, wrap: h('div', null, h('label', { class: 'label', for: id }, label), input) };
    };
    const nxt = mk('fp_new', 'New password');
    const rep = mk('fp_rep', 'Confirm new password');
    const err = h('p', { class: 'form-error', role: 'alert' });
    const btn = h('button', { class: 'btn btn-primary h-11 w-full', type: 'submit' }, 'Save password & continue');
    const rule = t => h('li', { class: 'flex items-center gap-2' }, icon('check', 'size-3.5 text-sky-700'), t);
    const form = h('form', { class: 'w-full max-w-sm', novalidate: true },
      h('h2', { class: 'text-2xl font-semibold tracking-tight text-sky-950' }, 'Set your own password'),
      h('p', { class: 'mt-1 text-sm text-slate-500' }, 'First sign-in for ' + state.user.ulb_name + '. Replace the default password with one only you know.'),
      h('div', { class: 'mt-8 space-y-4' },
        nxt.wrap, rep.wrap,
        h('ul', { class: 'space-y-1 text-xs text-slate-500' },
          rule('At least 10 characters'), rule('Must not contain your username'), rule('Must not be the default password')),
        err, btn,
        h('button', { class: 'btn btn-ghost w-full', type: 'button', onclick: signOut }, icon('logout', 'size-4'), 'Sign out')));
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      err.textContent = '';
      const a = nxt.input.value, b = rep.input.value;
      if (!a) { showError(err, 'Enter a new password.'); return; }
      if (a.length < 10) { showError(err, 'Use at least 10 characters.'); return; }
      if (a.toLowerCase().indexOf(state.user.username) > -1) { showError(err, 'The password must not contain your username.'); return; }
      if (a !== b) { showError(err, 'The two passwords do not match.'); return; }
      busy(btn, true, 'Saving…');
      try {
        state.user = await Api.setFirstPassword(a);
        renderLoading('Loading your data…');
        await loadData();
        state.view = landing();
        renderApp();
        toast('Password set. Welcome to the portal.', 'ok');
      } catch (e) {
        if (!form.isConnected) { Api.clearToken(); state.user = null; return renderLogin(e.message); }   // failed while loading data
        if (e.code === 'AUTH') return handleError(e);
        showError(err, e.message); busy(btn, false); nxt.input.focus();
      }
    });
    authLayout(form);
    nxt.input.focus();
  }

  async function signOut() {
    if (state.dirty && !confirm('You have unsaved changes. Sign out anyway?')) return;
    state.dirty = false;
    await Api.logout();
    Object.assign(state, { user: null, profile: null, facilities: {}, editing: null });
    renderLogin('You have signed out.', 'ok');
  }

  /* ================= app shell ================= */
  function go(view, editing) {
    if (state.dirty && !confirm('You have unsaved changes. Leave this page?')) return;
    Object.assign(state, { dirty: false, view, editing: editing || null, navOpen: false });
    renderApp();
  }

  /** auth: sign-in page — no logos (they sit large beside the form) and no edge, so it runs into the dark panel. */
  function header(withMenu, auth) {
    const partners = (cfg.PARTNER_LOGOS || []).map(l => {
      const img = h('img', { class: (l.cls || 'h-9') + ' w-auto max-w-28 object-contain', src: l.src, alt: l.alt, referrerpolicy: 'no-referrer' });
      img.addEventListener('error', () => img.parentNode && img.parentNode.remove());
      return h('span', { class: 'hidden items-center border-r border-slate-200 pr-3 md:flex', title: l.alt }, img);
    });
    return h('header', { class: (auth ? 'site-header-flat lg:right-1/2' : 'site-header') + ' fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-3 bg-sky-950 px-4 sm:px-6 print:hidden' },
      h('div', { class: 'flex min-w-0 items-center gap-3' },
        withMenu === false ? null : h('button', { class: 'btn size-10 p-0 text-white hover:bg-white/10 lg:hidden', type: 'button', 'aria-label': state.navOpen ? 'Close menu' : 'Open menu', 'aria-expanded': String(state.navOpen),
          onclick: () => { state.navOpen = !state.navOpen; renderApp(); } }, icon(state.navOpen ? 'close' : 'menu')),
        h('span', { class: 'hidden size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-600 to-sky-900 shadow-md shadow-sky-900/20 sm:grid' }, icon('bolt', 'size-5 text-white')),
        h('div', { class: 'min-w-0 leading-tight' },
          h('p', { class: 'truncate text-base font-semibold tracking-tight text-white sm:text-lg' }, APP),
          h('p', { class: 'hidden truncate text-xs text-sky-200/80 sm:block' }, 'Assessment for WASH facilities'))),
      // logos are drawn for a light background, so they sit on a light plate
      auth ? null : h('div', { class: 'flex shrink-0 items-center gap-3 rounded-lg bg-white/95 px-3 py-1' },
        partners,
        h('span', { class: 'flex items-center' }, logo('h-10 w-auto max-w-36 object-contain'))));
  }

  function footer(auth) {
    const text = (cfg.FOOTER_TEXT || '© {year} CWAS, CRDF, CEPT University').replace('{year}', new Date().getFullYear());
    // sign-in page: text left-aligned with the panel copy; app pages: centred
    return h('footer', { class: (auth ? 'justify-start text-left lg:right-1/2 lg:px-12 ' : 'site-footer justify-center text-center ') + 'fixed inset-x-0 bottom-0 z-30 flex h-10 items-center gap-2 bg-sky-950 px-4 text-[11px] text-sky-100/60 sm:px-6 print:hidden' },
      h('span', { class: 'truncate' }, text + (cfg.POWERED_BY ? '  ·  Powered by ' + cfg.POWERED_BY : '')));
  }

  /** Who to contact for a password reset (sign-in page). */
  function supportBox() {
    const emails = cfg.SUPPORT_EMAILS || [];
    return h('div', { class: 'mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4' },
      h('p', { class: 'text-sm font-semibold text-slate-800' }, 'Forgot your password?'),
      h('p', { class: 'mt-1 text-xs text-slate-500' }, 'For a password reset, contact the ' + (cfg.SUPPORT_ORG || 'portal administrator') + (emails.length ? ':' : '.')),
      emails.length ? h('div', { class: 'mt-3 flex flex-col gap-2' }, emails.map(e =>
        h('a', { class: 'inline-flex items-center gap-2 text-sm font-medium text-sky-800 hover:underline underline-offset-2', href: 'mailto:' + e }, icon('mail', 'size-4 text-sky-600'), e))) : null);
  }

  /** Shown while data loads (page refresh, sign-in). */
  function renderLoading(message) {
    // placeholders shaped like the app (side panel + page) so the switch to real content does not jump
    const bar = cls => h('div', { class: 'skeleton ' + cls });
    const navBar = cls => h('div', { class: 'animate-pulse rounded-lg bg-white/10 ' + cls });
    progressWidth(false);
    root.replaceChildren(header(false), footer(),
      h('aside', { class: 'fixed bottom-10 left-0 top-16 z-40 hidden w-72 flex-col gap-2 bg-sky-800 p-4 lg:flex', 'aria-hidden': 'true' },
        navBar('mb-2 h-3 w-24'), navBar('h-10'), navBar('h-10'), navBar('h-10')),
      h('main', { class: 'pt-16 pb-10 lg:pl-72', 'aria-busy': 'true' },
        h('div', { class: 'mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8' },
          h('div', { class: 'mb-6 flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3', role: 'status' },
            loaderMark(),
            h('div', null,
              h('p', { class: 'text-sm font-semibold text-sky-950' }, message || 'Loading…'),
              h('p', { class: 'mt-0.5 text-xs text-slate-500' }, 'This takes only a few seconds.'))),
          h('div', { class: 'space-y-4', 'aria-hidden': 'true' }, bar('h-8 w-64'), bar('h-14'), bar('h-72')))));
  }

  /** Bolt mark inside a spinning ring (same as the first-load screen in index.html). */
  function loaderMark() {
    return h('span', { class: 'relative grid size-12 shrink-0 place-items-center', 'aria-hidden': 'true' },
      h('span', { class: 'loader-ring absolute inset-0 rounded-full border-[3px] border-sky-200 border-t-sky-700' }),
      h('span', { class: 'grid size-8 place-items-center rounded-full bg-gradient-to-br from-sky-600 to-sky-900' }, icon('bolt', 'size-4 text-white')));
  }

  function sidebar() {
    const p = state.profile, n = p.connections, saved = countSaved();
    const item = (view, ic, label, badge, disabled) => h('button', {
      class: 'nav-item', type: 'button', disabled: disabled || null,
      'aria-current': state.view === view || (view === 'consumption' && state.view === 'bulk') ? 'page' : null, onclick: () => go(view)
    }, icon(ic), h('span', { class: 'flex-1' }, label), badge);
    const pill = (text, cls) => h('span', { class: 'rounded-full px-2 py-0.5 text-[11px] font-semibold ' + cls }, text);
    const initials = (state.user.ulb_name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

    return h('aside', {
      class: 'fixed bottom-10 left-0 top-16 z-40 flex w-72 flex-col bg-sky-800 transition-transform duration-200 lg:translate-x-0 print:hidden ' +
        (state.navOpen ? 'translate-x-0' : '-translate-x-full')
    },
      h('nav', { class: 'flex-1 space-y-1 overflow-y-auto p-4', 'aria-label': 'Assessment' },
        h('p', { class: 'px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-sky-100/70' }, 'Assessment'),
        item('profile', 'building', 'City profile', p.updated_at ? pill(String(n), 'bg-white/15 text-white') : null),
        item('consumption', 'bolt', 'Energy Consumption profiles', n ? pill(saved + '/' + n, saved === n ? 'bg-emerald-400/30 text-emerald-50' : 'bg-white/15 text-white') : null, n === 0),
        item('review', 'badge', 'Review & submit',
          isLocked() ? pill('Submitted', 'bg-emerald-400/30 text-emerald-50') : p.status === 'reopened' ? pill('Reopened', 'bg-amber-300/30 text-amber-50') : null, n === 0)),
      h('div', { class: 'border-t border-white/15 bg-sky-900/50 p-4' },
        h('div', { class: 'flex items-center gap-3' },
          h('span', { class: 'grid size-10 shrink-0 place-items-center rounded-full bg-sky-950 text-sm font-semibold text-white' }, initials),
          h('div', { class: 'min-w-0' },
            h('p', { class: 'line-clamp-2 text-sm font-semibold leading-snug text-white' }, state.user.ulb_name),
            h('p', { class: 'truncate text-xs text-sky-100/70' }, 'Class ' + state.user.ulb_class + ' · ' + state.user.username))),
        h('div', { class: 'mt-3 grid gap-2 ' + (state.user.admin ? 'grid-cols-1' : 'grid-cols-2') },
          state.user.admin ? null :   // an admin session cannot change the city's password
            h('button', { class: 'btn btn-sm btn-on-dark', type: 'button', 'aria-current': state.view === 'password' ? 'page' : null, onclick: () => go('password') }, icon('key', 'size-4'), 'Password'),
          h('button', { class: 'btn btn-sm btn-signout', type: 'button', onclick: signOut }, icon('logout', 'size-4'), 'Sign out'))));
  }

  function renderApp() {
    let view;
    if (state.view === 'password') view = passwordView();
    else if (state.view === 'review') view = reviewView();
    else if (state.view === 'profile') view = profileView();
    else if (state.view === 'bulk') view = bulkView();
    else if (state.editing) view = sheetView();
    else view = consumptionView();
    if (isLocked() && (state.view === 'profile' || state.editing)) readOnly(view);
    progressWidth(false);

    root.replaceChildren(...[
      header(),
      footer(),
      state.navOpen ? h('div', { class: 'fixed inset-x-0 top-16 bottom-10 z-30 bg-slate-900/30 lg:hidden', onclick: () => { state.navOpen = false; renderApp(); } }) : null,
      sidebar(),
      h('main', { id: 'main', class: 'pt-16 pb-10 lg:pl-72' },
        h('div', { class: 'mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8' }, adminBanner(), banner(), view))
    ].filter(Boolean));
    const t = root.querySelector('main h1');
    if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }

  /** Signed in with the super password: always visible, so an admin session is never mistaken for the city's own. */
  function adminBanner() {
    if (!state.user.admin) return null;
    return h('div', { class: 'mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden' },
      icon('key', 'size-5'),
      h('span', { class: 'flex-1' }, h('span', { class: 'font-semibold' }, 'Admin view of ' + state.user.ulb_name),
        ' · Changes are saved as admin. Final submission is left to the city.'),
      h('button', { class: 'btn btn-sm btn-secondary', type: 'button', onclick: signOut }, 'Exit admin view'));
  }

  function banner() {
    const p = state.profile;
    if (isLocked() && state.view !== 'review') {
      return h('div', { class: 'mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 print:hidden' },
        icon('lock', 'size-5'), h('span', { class: 'flex-1 font-medium' }, 'Submitted · read-only'),
        h('button', { class: 'btn btn-sm btn-secondary', type: 'button', onclick: () => go('review') }, 'Acknowledgement'));
    }
    if (p.status === 'reopened') {
      return h('div', { class: 'mb-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 print:hidden' },
        icon('alert', 'size-5'), 'Reopened for correction. Submit again when done.');
    }
    return null;
  }

  function pageHead(title, sub, right) {
    return h('div', { class: 'mb-6 flex flex-wrap items-end justify-between gap-3' },
      h('div', { class: 'min-w-0' },
        h('h1', { class: 'text-2xl font-semibold tracking-tight text-sky-950 outline-none' }, title),
        sub ? h('p', { class: 'mt-1 text-sm text-slate-500' }, sub) : null),
      right ? h('div', { class: 'flex flex-wrap items-center gap-2' }, right) : null);
  }

  function card(title, ic, right, body, bodyCls) {
    return h('section', { class: 'card' },
      title ? h('div', { class: 'card-head' }, h('h2', { class: 'card-title' }, ic ? icon(ic, 'size-5 text-sky-700') : null, title), right || null) : null,
      h('div', { class: bodyCls === undefined ? 'card-body' : bodyCls }, body));
  }

  /** After final submission: same screens, nothing editable. */
  function readOnly(view) {
    view.querySelectorAll('[data-edit]').forEach(el => el.remove());
    view.querySelectorAll('input, select, textarea, button[data-ctl]').forEach(el => { el.disabled = true; });
  }

  /* ================= reusable controls ================= */
  function stepper(id, value, max, label, onChange, sm) {
    const input = h('input', { id, type: 'number', inputmode: 'numeric', min: 0, max, step: 1, value,
      class: (sm ? 'h-8 w-11' : 'h-10 w-14') + ' border-x border-slate-300 bg-white text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:bg-sky-50 disabled:bg-slate-100' });
    let cur = value;
    const set = v => {
      v = Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
      if (v !== cur) state.dirty = true;
      cur = v; input.value = v; onChange(v);
    };
    input.addEventListener('input', () => {
      const v = Number(input.value);
      cur = Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : 0;
      state.dirty = true; onChange(cur);
    });
    input.addEventListener('blur', () => set(input.value));
    const b = (txt, aria, d) => h('button', { type: 'button', 'data-ctl': true, 'aria-label': aria + ' ' + label,
      class: (sm ? 'h-8 w-8' : 'h-10 w-10') + ' grid place-items-center text-lg font-medium text-sky-800 transition hover:bg-sky-50 disabled:text-slate-400 disabled:hover:bg-transparent',
      onclick: () => set(cur + d) }, txt);
    return h('div', { class: 'inline-flex shrink-0 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-xs' },
      b('−', 'Decrease', -1), input, b('+', 'Increase', 1));
  }

  /** Page links under a paginated table: Previous · 1 … 4 5 6 … 12 · Next */
  function pager(page, pages, count, onGo, noun) {
    if (pages <= 1) return null;
    const from = (page - 1) * S.PAGE_SIZE + 1, to = Math.min(count, page * S.PAGE_SIZE);
    const nums = [];
    for (let i = 1; i <= pages; i++) {
      if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    const btn = (label, target, aria) => h('button', {
      type: 'button', class: 'btn btn-sm min-w-8 px-2 ' + (target === page && typeof label === 'number' ? 'btn-primary' : 'btn-ghost'),
      disabled: target < 1 || target > pages || null, 'aria-label': aria || null,
      'aria-current': target === page && typeof label === 'number' ? 'page' : null, onclick: () => onGo(target)
    }, label);
    return h('nav', { class: 'flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3 py-2.5', 'aria-label': 'Pages' },
      h('span', { class: 'text-xs tabular-nums text-slate-500' }, (noun || 'Showing') + ' ' + from + '–' + to + ' of ' + count),
      h('div', { class: 'flex flex-wrap items-center gap-1' },
        btn('Previous', page - 1),
        nums.map(n => n === '…' ? h('span', { class: 'px-1 text-xs text-slate-400' }, '…') : btn(n, n, 'Page ' + n)),
        btn('Next', page + 1)));
  }

  /**
   * Saves [{ seq, data }…] in batches of SAVE_BATCH (one server lock per batch).
   * Returns { saved: {seq: profile}, errors: {seq: message}, stop } — stop is a session/lock error that ends the run.
   */
  const SAVE_BATCH = 25;
  async function saveMany(items, onProgress) {
    const saved = {}, errors = {};
    for (let i = 0; i < items.length; i += SAVE_BATCH) {
      const chunk = items.slice(i, i + SAVE_BATCH);
      try {
        const res = await Api.call('saveConnections', { items: chunk });
        res.saved.forEach(r => { saved[r.seq] = r; state.facilities[r.seq] = r; });
        res.errors.forEach(e => { if (e.seq) errors[e.seq] = e.error; });
      } catch (e) {
        if (e.code === 'AUTH' || e.code === 'LOCKED_SUBMITTED') return { saved, errors, stop: e };
        chunk.forEach(x => { errors[x.seq] = e.message; });
      }
      if (onProgress) onProgress(Math.min(items.length, i + SAVE_BATCH), items.length);
    }
    return { saved, errors };
  }

  /** Runs fn over items, at most `limit` at a time. */
  async function runPool(items, limit, fn) {
    let i = 0;
    const worker = async () => { while (i < items.length) await fn(items[i++]); };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  }

  /** Bottom bar with Back / Save / Save & next buttons. */
  const actionBar = (...btns) => h('div', { class: 'sticky bottom-12 z-30 flex flex-wrap items-center justify-end gap-2 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-lg shadow-slate-900/10 backdrop-blur print:hidden' }, btns);

  /* ================= step 1 · city profile ================= */
  function profileView() {
    const p = state.profile;
    const counts = Object.assign({}, p.counts);
    let connections = p.connections;
    const err = h('p', { class: 'form-error', role: 'alert' });
    const facChip = h('span', { class: 'chip chip-sky' });
    const catChip = {};
    S.categories.forEach(c => { catChip[c.key] = h('span', { class: 'chip chip-slate normal-case tracking-normal' }); });
    const recalc = () => {
      const sum = list => list.reduce((s, ft) => s + (counts[ft.key] || 0), 0);
      facChip.textContent = 'Total ' + sum(S.facilityTypes);
      S.categories.forEach(c => { catChip[c.key].textContent = sum(S.facilityTypes.filter(ft => ft.cat === c.key)); });
    };

    const facBox = ft => {
      const used = linkedTo(ft.key);
      return h('div', { class: 'flex items-center justify-between gap-3 px-3 py-1.5' },
        h('label', { for: 'c_' + ft.key, class: 'flex min-w-0 cursor-pointer items-center gap-2' },
          h('span', { class: 'chip chip-sky w-12 justify-center' }, ft.code),
          h('span', { class: 'truncate text-sm font-medium text-slate-700', title: ft.label }, ft.label),
          used ? h('span', { class: 'chip chip-green' }, used + ' linked') : null),
        stepper('c_' + ft.key, counts[ft.key] || 0, S.MAX_PER_TYPE, ft.label, v => { counts[ft.key] = v; recalc(); }, true));
    };
    // categories flow into two columns (water | sanitation + SWM)
    const facSections = h('div', { class: 'gap-4 md:columns-2' }, S.categories.map(c => h('div', { class: 'mb-4 break-inside-avoid last:mb-0' },
      h('h3', { class: 'mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500' }, c.label, catChip[c.key]),
      h('div', { class: 'divide-y divide-slate-100 rounded-xl border border-slate-200' }, S.facilityTypes.filter(ft => ft.cat === c.key).map(facBox)))));
    recalc();

    async function save(btn, next) {
      err.textContent = '';
      if (next && !connections) { showError(err, 'Enter the number of electricity connections to continue.'); return; }
      busy(btn, true);
      try {
        state.profile = await Api.call('saveProfile', { connections, counts });
        state.dirty = false;
        toast('City profile saved.', 'ok');
        go(next ? 'consumption' : 'profile');
      } catch (e) { busy(btn, false); handleError(e, err); }
    }
    const saveBtn = h('button', { class: 'btn btn-secondary', type: 'button', 'data-edit': true, onclick: ev => save(ev.currentTarget, false) }, 'Save');
    const nextBtn = h('button', { class: 'btn btn-primary', type: 'button', 'data-edit': true, onclick: ev => save(ev.currentTarget, true) }, 'Save & next');

    return h('div', { class: 'space-y-4' },
      pageHead('City profile', p.ulb_name + ' · Class ' + p.ulb_class,
        lastSaved(p)),
      card(null, null, null,
        h('div', { class: 'flex flex-wrap items-center justify-between gap-3' },
          h('label', { for: 'c_conn', class: 'flex cursor-pointer items-center gap-2' },
            icon('bolt', 'size-5 text-sky-700'),
            h('span', { class: 'text-sm font-semibold text-sky-950' }, 'Number of electricity connections'),
            h('span', { class: 'text-xs text-slate-500' }, '· one per consumer number')),
          stepper('c_conn', connections, S.MAX_CONNECTIONS, 'electricity connections', v => { connections = v; recalc(); }, true)), 'px-4 py-2.5'),
      card('WASH facilities', 'building', facChip, facSections, 'p-4'),
      actionBar(err, saveBtn, nextBtn,
        isLocked() ? h('button', { class: 'btn btn-primary', type: 'button', onclick: () => go('consumption') }, 'Next') : null));
  }

  /* ================= step 2 · connection list ================= */
  const pageOf = seq => Math.ceil(seq / S.PAGE_SIZE);
  const openSheet = seq => go('consumption', { page: pageOf(seq), focus: seq });

  function consumptionView() {
    const total = state.profile.connections;
    if (!total) {
      return h('div', null, pageHead('Energy Consumption profiles'),
        card(null, null, null, h('div', { class: 'flex flex-col items-center gap-3 py-8 text-center' },
          h('p', { class: 'text-sm text-slate-500' }, 'Add electricity connections in the city profile first.'),
          h('button', { class: 'btn btn-primary', type: 'button', onclick: () => go('profile') }, 'Open city profile'))));
    }
    const all = [];
    for (let i = 1; i <= total; i++) all.push({ seq: i, c: state.facilities[i] || null });
    const groups = { all: all, pending: all.filter(x => !x.c), update: all.filter(x => needsUpdate(x.c)), saved: all.filter(x => x.c) };
    if (!groups[state.filter]) state.filter = 'all';
    const done = groups.saved.length;
    const locked = isLocked();
    const bar = h('div', { class: 'h-full rounded-full bg-sky-700 transition-all' });
    bar.style.width = Math.round(done / total * 100) + '%';

    const filters = [['all', 'All'], ['pending', 'Not started'], ['update', 'Needs update'], ['saved', 'Saved']].filter(([k]) => k !== 'update' || groups.update.length).map(([k, label]) =>
      h('button', { type: 'button', class: 'chip-option h-8 text-xs', 'aria-pressed': String(state.filter === k),
        onclick: () => { state.filter = k; state.page = 1; renderApp(); } }, label, h('span', { class: 'opacity-70' }, groups[k].length)));

    const list = groups[state.filter];
    const pages = Math.max(1, Math.ceil(list.length / S.PAGE_SIZE));
    state.page = Math.min(Math.max(1, state.page || 1), pages);
    const shown = list.slice((state.page - 1) * S.PAGE_SIZE, state.page * S.PAGE_SIZE);

    const status = c => !c ? h('span', { class: 'chip chip-slate' }, 'Not started')
      : needsUpdate(c) ? h('span', { class: 'chip chip-amber', title: 'Answer the new questions, e.g. connection category' }, 'Needs update')
        : h('span', { class: 'chip chip-green' }, icon('check', 'size-3'), 'Saved');
    const rows = shown.map(({ seq, c }) => {
      const types = c ? S.parseTypes(c.facility_types).map(typeOf).filter(Boolean) : [];
      return h('tr', null,
        h('td', { class: 'tabular-nums' }, seq),
        h('td', { class: 'tabular-nums' }, c ? c.consumer_no : '–'),
        h('td', null, types.length ? h('div', { class: 'flex flex-wrap gap-1' }, types.map(t => h('span', { class: 'chip chip-sky', title: t.label }, t.code))) : '–'),
        h('td', { class: 'max-w-64' }, c ? h('p', { class: 'truncate font-medium text-slate-900', title: c.facility_name }, c.facility_name) : '–'),
        h('td', null, h('div', { class: 'flex flex-wrap gap-1' }, status(c),
          c && c.bill_file_name ? h('span', { class: 'chip chip-sky', title: c.bill_file_name }, icon('doc', 'size-3'), 'Bill') : null)),
        h('td', { class: 'text-right' },
          c || locked ? h('button', { class: 'btn btn-xs btn-secondary', type: 'button', onclick: () => openSheet(seq) }, locked ? 'View' : 'Edit') : null));
    });
    const table = card(null, null, null, [
      h('div', { class: 'overflow-x-auto p-2' }, h('table', { class: 'table min-w-[44rem]' },
        h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'Consumer no.'), h('th', null, 'Facility connection'),
          h('th', null, 'Facility name'), h('th', null, 'Status'), h('th', { class: 'text-right' }, 'Action'))),
        h('tbody', null, rows))),
      pager(state.page, pages, list.length, n => { state.page = n; renderApp(); })], '');

    const firstOpen = groups.pending.length ? groups.pending[0].seq : 1;
    const way = (desc, btn) => h('div', { class: 'flex flex-1 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2' },
      h('p', { class: 'text-xs text-slate-500' }, desc), btn);
    return h('div', { class: 'space-y-6' },
      pageHead('Energy Consumption profiles', 'One profile per electricity connection',
        locked ? h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openSheet(firstOpen) }, 'Open data sheet') : null),
      locked ? null : h('div', { class: 'flex flex-col gap-3 sm:flex-row' },
        way('Submit many connections details at once, via spreadsheet.',
          h('button', { class: 'btn btn-sm btn-primary', type: 'button', onclick: () => go('bulk') }, icon('upload', 'size-4'), 'Bulk upload')),
        way('Submit one connection detail at a time, in the portal.',
          h('button', { class: 'btn btn-sm btn-primary', type: 'button', onclick: () => openSheet(firstOpen) }, icon('plus', 'size-4'), 'Add individually'))),
      h('div', { class: 'flex flex-wrap items-center gap-x-6 gap-y-3' },
        h('div', { class: 'flex flex-wrap gap-2' }, filters),
        h('div', { class: 'flex min-w-48 flex-1 items-center gap-3' },
          h('div', { class: 'h-2 flex-1 overflow-hidden rounded-full bg-slate-200', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': done, 'aria-label': 'Profiles saved' }, bar),
          h('span', { class: 'chip chip-sky text-sm' }, done + ' / ' + total + ' saved'))),
      rows.length ? table
        : h('p', { class: 'rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500' }, 'Nothing here.'),
      actionBar(
        h('button', { class: 'btn btn-secondary mr-auto', type: 'button', onclick: () => go('profile') }, icon('back', 'size-4'), 'City profile'),
        done < total && !locked ? h('span', { class: 'text-xs text-slate-500' }, plural(total - done, 'profile') + ' still to fill') : null,
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => go('review') }, 'Submit & Next')));
  }

  /* ================= step 2 · data sheet (questions down, one column per connection) ================= */
  const fullLabel = f => f.group ? S.groups[f.group].label + ' · ' + f.label : f.label;
  /** Saved value for the sheet; older profiles have no "Solar installed" answer, so it is read from the capacity. */
  function savedValue(c, key) {
    if (!c) return '';
    if (key === 'solar_installed' && (c[key] === undefined || c[key] === '')) return c.solar_kw === 'NA' ? 'No' : typeof c.solar_kw === 'number' ? 'Yes' : '';
    return c[key] === undefined || c[key] === null ? '' : c[key];
  }

  function sheetView() {
    const total = state.profile.connections;
    const pages = Math.max(1, Math.ceil(total / S.PAGE_SIZE));
    const page = Math.min(Math.max(1, state.editing.page || 1), pages);
    const locked = isLocked();
    const seqs = [];
    for (let s = (page - 1) * S.PAGE_SIZE + 1; s <= Math.min(total, page * S.PAGE_SIZE); s++) seqs.push(s);

    const used = new Set();
    seqs.forEach(s => S.parseTypes((state.facilities[s] || {}).facility_types).forEach(k => used.add(k)));
    const typeChoices = S.facilityTypes.filter(ft => state.profile.counts[ft.key] > 0 || used.has(ft.key));
    const summary = h('div', { class: 'rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700', role: 'alert', tabindex: '-1', hidden: true });

    const setChip = (col, kind) => {
      if (kind === 'saved' && needsUpdate(col.existing)) kind = 'update';
      const m = { saved: ['chip chip-green', 'Saved'], update: ['chip chip-amber', 'Needs update'], new: ['chip chip-slate', 'Not started'], edited: ['chip chip-amber', 'Edited'] }[kind];
      col.chip.className = m[0]; col.chip.textContent = m[1];
    };
    const cols = seqs.map(seq => {
      const col = { seq, existing: state.facilities[seq] || null, ctl: {}, dirty: false, file: null, chip: h('span') };
      setChip(col, col.existing ? 'saved' : 'new');
      return col;
    });
    const markDirty = col => { state.dirty = true; col.dirty = true; setChip(col, 'edited'); };

    function cell(col, f, row) {
      const v = savedValue(col.existing, f.key);
      const id = 'c' + col.seq + '_' + f.key;
      const aria = 'Connection ' + col.seq + ', ' + fullLabel(f);
      let ctl;
      if (f.type === 'facilityTypes') {
        const picked = new Set(S.parseTypes(v));
        ctl = h('div', { id, role: 'group', 'aria-label': aria, tabindex: '-1',
          class: 'flex min-w-44 max-w-60 flex-wrap gap-1 p-1.5 outline-none aria-[invalid=true]:bg-red-50 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-inset aria-[invalid=true]:ring-red-500' },
          typeChoices.length ? typeChoices.map(t => h('button', {
            type: 'button', 'data-ctl': true, class: 'cell-chip', title: t.label, 'aria-pressed': String(picked.has(t.key)),
            onclick: ev => { picked.has(t.key) ? picked.delete(t.key) : picked.add(t.key); ev.currentTarget.setAttribute('aria-pressed', String(picked.has(t.key))); markDirty(col); }
          }, t.code)) : h('span', { class: 'px-1 py-1.5 text-xs text-slate-400' }, 'Add facilities in the city profile'));
        ctl.getValue = () => typeChoices.map(t => t.key).filter(k => picked.has(k));
      } else if (f.type === 'select' || f.type === 'tod') {
        const opts = f.type === 'tod' ? S.todOptions : f.options.map(o => ({ value: o, label: o }));
        ctl = h('select', { id, class: 'cell', 'aria-label': aria, 'data-row': row, 'data-col': col.seq },
          h('option', { value: '' }, '–'),
          opts.map(o => h('option', { value: o.value, selected: String(v) === o.value || null }, o.label)));
        ctl.addEventListener('change', () => markDirty(col));
      } else {
        const im = f.type === 'number' ? 'decimal' : f.type === 'digits' ? 'numeric' : null;
        ctl = h('input', { id, class: 'cell' + (f.type === 'number' ? ' text-right tabular-nums' : (f.type === 'digits' || f.type === 'consumerNo') ? ' tabular-nums' : ''),
          type: 'text', inputmode: im, autocomplete: 'off', maxlength: f.maxLen || 20, placeholder: f.placeholder || null,
          'aria-label': aria, 'data-row': row, 'data-col': col.seq, value: v === 'NA' ? '' : v });
        // Drop characters that can never be valid for this field, as the user types
        const junk = f.type === 'number' ? (f.na ? /[^0-9.,NAna]/g : /[^0-9.,]/g)
          : f.type === 'digits' ? /\D/g
            : f.type === 'consumerNo' ? /[^0-9A-Za-z-]/g : null;
        ctl.addEventListener('input', () => {
          if (junk) {
            const before = ctl.value, clean = before.replace(junk, '');
            if (clean !== before) {
              const pos = Math.max(0, (ctl.selectionStart || 0) - (before.length - clean.length));
              ctl.value = clean;
              try { ctl.setSelectionRange(pos, pos); } catch (e) { /* not supported on this input */ }
            }
          }
          markDirty(col);
          if (ctl.getAttribute('aria-invalid') === 'true') checkCell(col, f, false);   // clear the red as soon as it is fixed
        });
        ctl.addEventListener('blur', () => checkCell(col, f, true));
      }
      col.ctl[f.key] = ctl;
      return h('td', null, ctl);
    }

    // Check one cell when the user leaves it; blank cells are left alone until Save
    function checkCell(col, f, announce) {
      const c = col.ctl[f.key], v = String(c.value).trim();
      const err = v === '' || c.disabled ? null : S.validateFacility({ [f.key]: v }).errors[f.key] || null;
      const shown = c.getAttribute('aria-invalid') === 'true' ? c.title : null;
      c.setAttribute('aria-invalid', String(!!err));
      if (!err) { c.removeAttribute('title'); return; }
      c.title = err;
      if (announce && err !== shown) toast('Connection ' + col.seq + ' · ' + fullLabel(f) + ': ' + err, 'error');
    }

    function billCell(col) {
      const e = col.existing;
      const file = h('input', { type: 'file', id: 'bill_' + col.seq, accept: S.BILL.accept, class: 'sr-only' });
      const name = h('span', { class: 'truncate' }, e && e.bill_file_name ? e.bill_file_name : 'Attach sample bill');
      file.addEventListener('change', () => {
        const f = file.files[0];
        if (!f) return;
        if (S.BILL.mimes.indexOf(f.type) === -1) { toast('Connection ' + col.seq + ': use a PDF, JPG or PNG file.', 'error'); file.value = ''; return; }
        if (f.size > S.BILL.maxBytes) { toast('Connection ' + col.seq + ': file is ' + (f.size / 1048576).toFixed(1) + ' MB. Limit is 10 MB.', 'error'); file.value = ''; return; }
        col.file = f; name.textContent = f.name; markDirty(col);
      });
      return h('td', { class: 'relative' },   // keeps the hidden file input inside the scroll box
        h('label', { for: file.id, 'data-edit': true, title: 'PDF, JPG or PNG · max 10 MB',
          class: 'flex h-10 min-w-44 max-w-56 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-medium text-sky-800 hover:bg-sky-50' },
          icon(e && e.bill_file_name ? 'doc' : 'upload', 'size-4 shrink-0'), name, file),
        locked ? h('span', { class: 'block truncate px-2.5 py-2 text-xs text-slate-600' }, e && e.bill_file_name ? e.bill_file_name : '–') : null);
    }

    const question = (no, label, unit, hint, sub) => h('th', { scope: 'row', class: 'sheet-q' + (sub ? ' font-normal' : '') },
      h('span', { class: 'flex items-baseline gap-1.5' },
        h('span', { class: 'w-6 shrink-0 text-xs tabular-nums text-slate-400' }, no),
        h('span', { class: sub ? 'tabular-nums' : null }, label, unit ? h('span', { class: 'ml-1 text-xs font-normal text-slate-500' }, '(' + unit + ')') : null)),
      hint ? h('span', { class: 'mt-0.5 block pl-7.5 text-[11px] font-normal text-slate-400' }, hint) : null);

    const body = [];
    let qn = 0, lastGroup = null;
    S.fields.forEach((f, row) => {
      if (!f.group) qn++;
      else if (f.group !== lastGroup) {
        qn++;
        const g = S.groups[f.group];
        body.push(h('tr', null, question(qn + '.', g.label, null, g.hint), h('td', { colspan: cols.length, class: 'bg-slate-50' })));
      }
      lastGroup = f.group || null;
      body.push(h('tr', null, f.group ? question('', f.label, null, null, true) : question(qn + '.', f.label, f.unit, f.hint), cols.map(c => cell(c, f, row))));
    });
    body.push(h('tr', null, question((qn + 1) + '.', 'Sample electricity bill', null, 'Optional · upload a few recent bills as samples'), cols.map(billCell)));

    // Solar capacity applies only when solar is installed
    cols.forEach(col => {
      const sync = () => {
        const off = col.ctl.solar_installed.value === 'No';
        col.ctl.solar_kw.disabled = off;
        col.ctl.solar_kw.placeholder = off ? 'NA' : '';
        if (off) { col.ctl.solar_kw.value = ''; col.ctl.solar_kw.setAttribute('aria-invalid', 'false'); col.ctl.solar_kw.removeAttribute('title'); }
      };
      col.ctl.solar_installed.addEventListener('change', sync);
      sync();
    });

    const table = h('table', { class: 'sheet' },
      h('thead', null, h('tr', null,
        h('th', { class: 'sheet-corner', scope: 'col' }, 'Question'),
        cols.map(c => h('th', { scope: 'col', class: 'sheet-col' + (c.seq === state.editing.focus ? ' bg-sky-50' : ''), 'data-col': c.seq },
          h('div', { class: 'flex items-center justify-between gap-2' },
            h('span', { class: 'text-sm font-semibold text-sky-950' }, 'Connection ' + c.seq),
            c.existing ? h('button', { type: 'button', 'data-edit': true, class: 'btn btn-danger size-7 p-0', title: 'Delete profile',
              'aria-label': 'Delete profile for connection ' + c.seq, onclick: () => del(c) }, icon('trash', 'size-4')) : null),
          h('div', { class: 'mt-1' }, c.chip))))),
      h('tbody', null, body));

    // Enter moves down the column, as in a spreadsheet
    table.addEventListener('keydown', ev => {
      const t = ev.target;
      if (ev.key !== 'Enter' || !t.dataset || t.dataset.row === undefined) return;
      ev.preventDefault();
      for (let r = Number(t.dataset.row) + 1; r < S.fields.length; r++) {
        const n = table.querySelector('[data-row="' + r + '"][data-col="' + t.dataset.col + '"]');
        if (n && !n.disabled) { n.focus(); return; }
      }
    });

    const scroller = h('div', { class: 'max-h-[calc(100dvh-17rem)] min-h-80 overflow-auto' }, table);
    if (state.editing.focus) requestAnimationFrame(() => {
      const th = table.querySelector('th[data-col="' + state.editing.focus + '"]');
      if (th) scroller.scrollLeft += th.getBoundingClientRect().left - table.querySelector('.sheet-corner').getBoundingClientRect().right;
    });

    const blank = col => !col.file && S.fields.every(f => {
      const c = col.ctl[f.key], v = c.getValue ? c.getValue() : c.value;
      return Array.isArray(v) ? !v.length : String(v).trim() === '';
    });
    function collect() {
      const jobs = [], problems = [];
      cols.forEach(col => {
        S.fields.forEach(f => { col.ctl[f.key].setAttribute('aria-invalid', 'false'); col.ctl[f.key].removeAttribute('title'); });
        if (!col.dirty || (!col.existing && blank(col))) return;
        const data = {};
        S.fields.forEach(f => { const c = col.ctl[f.key]; data[f.key] = c.getValue ? c.getValue() : c.value; });
        if (data.solar_installed === 'No') data.solar_kw = 'NA';
        const v = S.validateFacility(data);
        if (v.valid) return jobs.push({ col, data: v.clean });
        S.fields.forEach(f => {
          if (!v.errors[f.key]) return;
          const c = col.ctl[f.key];
          c.setAttribute('aria-invalid', 'true'); c.title = v.errors[f.key];
          problems.push({ col, f, msg: v.errors[f.key] });
        });
      });
      return { jobs, problems };
    }
    function report(head, items) {
      summary.replaceChildren(
        h('p', { class: 'flex items-center gap-2 font-semibold' }, icon('alert'), head),
        h('ul', { class: 'mt-2 space-y-1 pl-7 font-normal' }, items.slice(0, 8),
          items.length > 8 ? h('li', null, '…and ' + (items.length - 8) + ' more, highlighted in red.') : null));
      summary.hidden = false; summary.focus();
      toast(head, 'error');
    }

    async function save(btn, next) {
      const { jobs, problems } = collect();
      if (problems.length) {
        return report(plural(problems.length, 'cell needs', 'cells need') + ' attention. Nothing was saved.', problems.map(p => h('li', null,
          h('button', { type: 'button', class: 'text-left hover:underline', onclick: () => p.col.ctl[p.f.key].focus() },
            'Connection ' + p.col.seq + ' · ' + fullLabel(p.f) + ': ' + p.msg))));
      }
      summary.hidden = true;
      const after = () => next ? (page < pages ? go('consumption', { page: page + 1 }) : go('review')) : go('consumption', { page });
      if (!jobs.length) {
        state.dirty = false;
        cols.forEach(c => { c.dirty = false; });
        return next ? after() : toast('No changes to save.', 'info');
      }
      busy(btn, true, 'Saving…');
      const res = await saveMany(jobs.map(j => ({ seq: j.col.seq, data: j.data })),
        (n, t) => btn.replaceChildren(spinner(), 'Saving ' + n + ' of ' + t + '…'));
      const failed = [];
      jobs.forEach(({ col }) => {
        if (res.saved[col.seq]) { col.existing = res.saved[col.seq]; col.dirty = false; setChip(col, 'saved'); }
        else failed.push('Connection ' + col.seq + ': ' + (res.errors[col.seq] || 'not saved.'));
      });
      const uploads = res.stop ? [] : jobs.map(j => j.col).filter(col => col.file && res.saved[col.seq]);
      if (uploads.length) btn.replaceChildren(spinner(), 'Uploading sample bills…');
      await runPool(uploads, 2, async col => {
        const f = col.file; col.file = null;
        try {
          Object.assign(state.facilities[col.seq], await Api.call('uploadBill', { seq: col.seq, fileName: f.name, mimeType: f.type, data: await toBase64(f) }));
        } catch (e) { failed.push('Connection ' + col.seq + ' was saved, but the sample bill did not upload: ' + e.message); }
      });
      state.dirty = cols.some(c => c.dirty);
      if (res.stop) return handleError(res.stop);
      busy(btn, false);
      if (failed.length) {
        return report(failed.length + ' of ' + jobs.length + ' did not go through. Your other entries are kept.', failed.map(m => h('li', null, m)));
      }
      toast(plural(jobs.length, 'profile') + ' saved.', 'ok');
      after();
    }

    async function del(col) {
      if (cols.some(c => c !== col && c.dirty)) return toast('Save your other changes before deleting a profile.', 'info');
      if (!confirm('Delete the profile for Connection ' + col.seq + '?')) return;
      try {
        await Api.call('deleteConnection', { seq: col.seq });
        delete state.facilities[col.seq];
        state.dirty = false;
        toast('Connection ' + col.seq + ' deleted.', 'ok');
        go('consumption', { page });
      } catch (e) { handleError(e); }
    }

    const back = () => go('consumption');
    const saveBtn = h('button', { class: 'btn btn-secondary', type: 'button', 'data-edit': true, onclick: ev => save(ev.currentTarget, false) }, 'Save');
    const nextBtn = h('button', { class: 'btn btn-primary', type: 'button', 'data-edit': true, title: page < pages ? 'Save and open the next ' + S.PAGE_SIZE + ' connections' : 'Save and go to Review & submit',
      onclick: ev => save(ev.currentTarget, true) }, 'Save & next');
    const savedHere = cols.filter(c => c.existing).length;

    return h('div', { class: 'space-y-4' },
      h('button', { class: 'btn btn-ghost btn-sm -ml-3', type: 'button', onclick: back }, icon('back', 'size-4'), 'All connections'),
      pageHead('Energy Consumption profiles', 'Connections ' + seqs[0] + '–' + seqs[seqs.length - 1] + ' of ' + total + ' · fill one column per connection',
        h('span', { class: 'chip chip-sky text-sm' }, savedHere + ' / ' + seqs.length + ' saved on this page')),
      summary,
      h('section', { class: 'card overflow-hidden' }, scroller,
        pager(page, pages, total, n => go('consumption', { page: n }), 'Connections')),
      locked ? null : h('p', { class: 'text-xs text-slate-500' }, 'Press Enter to move down a column. Columns left empty are skipped. Average values are from the last 12 monthly bills.'),
      actionBar(
        h('button', { class: 'btn btn-secondary mr-auto', type: 'button', onclick: back }, isLocked() ? 'Back' : 'Cancel'),
        saveBtn, nextBtn,
        locked ? h('button', { class: 'btn btn-primary', type: 'button', onclick: () => page < pages ? go('consumption', { page: page + 1 }) : go('review') }, 'Next') : null));
  }

  /* ================= step 2 · bulk upload (CSV / XLSX) ================= */
  const BULK_COLS = [{ key: 'seq', label: 'Connection no.' }]
    .concat(S.fields.map(f => ({ key: f.key, label: fullLabel(f) + (f.unit ? ' (' + f.unit + ')' : ''), f })));
  const normHead = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  /** One template value, as the spreadsheet shows it. */
  function bulkCell(c, f) {
    const v = savedValue(c, f.key);
    if (f.type === 'facilityTypes') return S.parseTypes(v).map(k => (typeOf(k) || { code: k }).code).join(', ');
    return v;
  }
  /** Spreadsheet text → the value the schema expects. */
  function bulkValue(f, raw) {
    if (raw === '') return '';
    if (f.type === 'facilityTypes') {
      return raw.split(/[,;/|]+/).map(x => x.trim().toLowerCase()).filter(Boolean)
        .map(x => (S.facilityTypes.find(t => t.code.toLowerCase() === x || t.key === x || t.label.toLowerCase() === x) || { key: x }).key);
    }
    if (f.type === 'select') return f.options.find(o => o.toLowerCase() === raw.toLowerCase()) || raw;
    if (f.type === 'tod') {
      const m = /^(na|\d+)\s*(h|hrs?|hours?)?$/i.exec(raw);
      return m ? (m[1].toLowerCase() === 'na' ? 'NA' : String(Number(m[1]))) : raw;
    }
    if (f.type === 'number') return raw.replace(/[₹,\s]/g, '');
    return raw;
  }

  function downloadTemplate() {
    const total = state.profile.connections;
    const rows = [BULK_COLS.map(c => c.label)];
    for (let s = 1; s <= total; s++) {
      const c = state.facilities[s] || null;
      rows.push([s].concat(S.fields.map(f => bulkCell(c, f))));
    }
    const codes = S.facilityTypes.map(t => t.code + ' = ' + t.label).join('; ');
    const guide = [['Column', 'What to enter']].concat(BULK_COLS.map(c => {
      const f = c.f;
      if (!f) return [c.label, 'Do not change. One row per electricity connection, 1 to ' + total + '.'];
      const what = f.type === 'facilityTypes' ? 'One or more codes, separated by commas. ' + codes
        : f.type === 'digits' ? f.minLen + ' to ' + f.maxLen + ' digits'
        : f.type === 'consumerNo' ? '16 digits, optionally followed by a hyphen and up to 3 letters/digits, e.g. 1234567890123456 or 1234567890123456-AB'
          : f.type === 'select' ? f.options.join(' / ') + (f.key === 'solar_installed' ? '. If No, leave Solar capacity blank.' : '')
            : f.type === 'tod' ? 'Hours in this slab: NA, or 1 to 6'
              : f.type === 'number' ? 'Number, ' + (f.minExclusive ? 'more than ' + f.min + ', up to ' : f.min + ' to ') + f.max + (f.hint ? '. ' + f.hint : '')
                : 'Text, up to ' + f.maxLen + ' characters';
      return [c.label, what];
    })).concat([[], ['Notes', 'Leave a row blank to skip it. A filled row replaces the saved profile for that connection. Upload sample bills on the data sheet.']]);
    const lists = BULK_COLS.map((c, i) => c.f && (c.f.type === 'select' || c.f.type === 'tod')
      ? { col: i, values: c.f.type === 'tod' ? S.todOptions.map(o => o.value) : c.f.options } : null).filter(Boolean);
    const blob = SheetIO.writeXlsx([
      { name: 'Profiles', rows, maxRow: total + 1, lists,
        widths: BULK_COLS.map(c => c.key === 'seq' ? 14 : c.key === 'facility_name' ? 32 : c.key === 'facility_types' ? 24 : Math.min(30, Math.max(14, c.label.length * 0.8))),
        textCols: [BULK_COLS.findIndex(c => c.key === 'consumer_no')] },
      { name: 'Guide', rows: guide, widths: [42, 110] }]);
    SheetIO.download(blob, 'consumption-profiles-' + (state.user.username || 'ulb') + '.xlsx');
  }

  /** Rows from the file → [{ line, seq, name, data, errors, replaces }]; header row may be anywhere above the data. */
  function parseBulk(rows) {
    const total = state.profile.connections;
    const hi = rows.findIndex(r => r.some(Boolean));
    if (hi < 0) throw new Error('The file is empty.');
    const head = rows[hi].map(normHead);
    const idx = {};
    BULK_COLS.forEach(c => {
      const names = [normHead(c.label), normHead(c.key), c.f && !c.f.group ? normHead(c.f.label) : null].filter(Boolean);
      const i = head.findIndex(x => names.indexOf(x) > -1);
      if (i > -1) idx[c.key] = i;
    });
    const missing = BULK_COLS.filter(c => idx[c.key] === undefined).map(c => c.label);
    if (missing.length) throw new Error('Columns not found: ' + missing.join(', ') + '. Download the template and use its header row.');

    const out = [], seen = {};
    rows.slice(hi + 1).forEach((r, i) => {
      const val = k => String(r[idx[k]] || '').trim();
      if (S.fields.every(f => val(f.key) === '')) return;
      const line = hi + i + 2, raw = val('seq'), seq = Number(raw);
      const item = { line, seq: raw, errors: [] };
      if (!/^\d+$/.test(raw) || seq < 1 || seq > total) item.errors.push('Connection no. must be 1 to ' + total + '.');
      else if (seen[seq]) item.errors.push('Connection ' + seq + ' is also on row ' + seen[seq] + '.');
      else { seen[seq] = line; item.seq = seq; item.replaces = !!state.facilities[seq]; }
      const data = {};
      S.fields.forEach(f => { data[f.key] = bulkValue(f, val(f.key)); });
      if (data.solar_installed === 'No') data.solar_kw = 'NA';
      const v = S.validateFacility(data);
      S.fields.forEach(f => { if (v.errors[f.key]) item.errors.push(fullLabel(f) + ': ' + v.errors[f.key]); });
      item.name = val('facility_name');
      item.data = v.clean;
      out.push(item);
    });
    if (!out.length) throw new Error('No filled rows found in the file.');
    return out;
  }

  function bulkView() {
    const locked = isLocked();
    const back = () => go('consumption');
    if (locked) {
      return h('div', null, pageHead('Bulk upload'),
        card(null, null, null, h('p', { class: 'text-sm text-slate-500' }, 'The data is submitted and locked.')));
    }
    let items = [], page = 1;
    const err = h('p', { class: 'form-error', role: 'alert' });
    const results = h('div', { class: 'space-y-4' });
    const file = h('input', { type: 'file', id: 'bulk_file', accept: '.xlsx,.csv', class: 'sr-only' });
    const fileName = h('span', { class: 'text-sm font-medium text-sky-800' }, 'Choose .xlsx or .csv file');
    const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', disabled: true }, 'Save & next');

    /** Facility types (counted in the city profile) that would have no connection once the ready rows are saved. */
    function unlinkedAfter(ok) {
      const types = {};
      for (let s = 1; s <= state.profile.connections; s++) {
        const row = ok.find(x => x.seq === s), c = state.facilities[s];
        (row ? row.data.facility_types : c ? c.facility_types : []).forEach(k => { types[k] = true; });
      }
      return S.facilityTypes.filter(t => state.profile.counts[t.key] > 0 && !types[t.key]);
    }

    function drawResults() {
      const ok = items.filter(x => !x.errors.length), bad = items.length - ok.length, rep = ok.filter(x => x.replaces).length;
      const unlinked = unlinkedAfter(ok);
      saveBtn.disabled = !ok.length;
      saveBtn.replaceChildren(ok.length ? 'Save ' + plural(ok.length, 'profile') + ' & next' : 'Save & next');
      const pages = Math.max(1, Math.ceil(items.length / S.PAGE_SIZE));
      page = Math.min(page, pages);
      const shown = items.slice((page - 1) * S.PAGE_SIZE, page * S.PAGE_SIZE);
      results.replaceChildren(
        h('div', { class: 'flex flex-wrap gap-2' },
          h('span', { class: 'chip chip-green text-sm' }, plural(ok.length, 'row') + ' ready'),
          bad ? h('span', { class: 'chip chip-red text-sm' }, plural(bad, 'row') + ' with errors · will be skipped') : null,
          unlinked.length ? h('span', { class: 'chip chip-amber text-sm' }, 'No connection yet for ' + unlinked.map(t => t.code).join(', ') + ' · needed before submission') : null,
          rep ? h('span', { class: 'chip chip-amber text-sm' }, plural(rep, 'saved profile') + ' will be replaced') : null),
        card(null, null, null, [
          h('div', { class: 'overflow-x-auto p-2' }, h('table', { class: 'table min-w-[40rem]' },
            h('thead', null, h('tr', null, h('th', null, 'Row'), h('th', null, 'Connection'), h('th', null, 'Facility name'), h('th', null, 'Result'))),
            h('tbody', null, shown.map(x => h('tr', null,
              h('td', { class: 'tabular-nums' }, x.line),
              h('td', { class: 'tabular-nums' }, x.seq || '–'),
              h('td', { class: 'max-w-56 truncate' }, x.name || '–'),
              h('td', null, x.errors.length
                ? h('ul', { class: 'space-y-0.5 text-xs text-red-700' }, x.errors.map(e => h('li', null, e)))
                : h('span', { class: 'chip ' + (x.replaces ? 'chip-amber' : 'chip-green') }, x.replaces ? 'Ready · replaces saved' : 'Ready'))))))),
          pager(page, pages, items.length, n => { page = n; drawResults(); }, 'Rows')], ''));
    }

    file.addEventListener('change', async () => {
      err.textContent = ''; items = []; page = 1; results.replaceChildren(); saveBtn.disabled = true;
      const f = file.files[0];
      if (!f) return;
      fileName.textContent = f.name;
      if (f.size > 5 * 1024 * 1024) { showError(err, 'File is larger than 5 MB.'); file.value = ''; return; }
      try {
        items = parseBulk(await SheetIO.readFile(f));
        drawResults();
        const unlinked = unlinkedAfter(items.filter(x => !x.errors.length)), bad = items.filter(x => x.errors.length).length;
        if (bad) toast(plural(bad, 'row has', 'rows have') + ' errors and will be skipped. See the Result column.', 'error');
        else if (unlinked.length) toast('You can save now. No connection yet for ' + unlinked.map(t => t.label).join(', ') + ': link them before final submission.', 'info');
      } catch (e) { showError(err, e.message); }
      file.value = '';
    });

    saveBtn.addEventListener('click', async () => {
      const ok = items.filter(x => !x.errors.length);
      if (ok.some(x => x.replaces) && !confirm('Replace ' + plural(ok.filter(x => x.replaces).length, 'saved profile') + ' with the uploaded data?')) return;
      busy(saveBtn, true, 'Saving…');
      const res = await saveMany(ok.map(x => ({ seq: x.seq, data: x.data })),
        (n, t) => saveBtn.replaceChildren(spinner(), 'Saving ' + n + ' of ' + t + '…'));
      ok.forEach(x => {
        if (res.saved[x.seq]) x.done = true;
        else if (res.errors[x.seq]) x.errors.push('Not saved: ' + res.errors[x.seq]);
      });
      if (res.stop) return handleError(res.stop);
      busy(saveBtn, false);
      const saved = ok.filter(x => x.done).length;
      items = items.filter(x => !x.done);
      if (items.length) {
        toast(saved + ' saved. ' + plural(items.length, 'row') + ' need attention.', saved ? 'info' : 'error');
        return drawResults();
      }
      toast(plural(saved, 'profile') + ' saved.', 'ok');
      state.filter = 'all'; state.page = 1;
      go('consumption');
    });

    return h('div', { class: 'space-y-6' },
      h('button', { class: 'btn btn-ghost btn-sm -mb-3 -ml-3', type: 'button', onclick: back }, icon('back', 'size-4'), 'All connections'),
      pageHead('Bulk upload', 'Fill many consumption profiles at once from a spreadsheet'),
      h('div', { class: 'grid gap-4 md:grid-cols-2' },
        card('1 · Download the template', 'doc', null, h('div', { class: 'space-y-3' },
          h('p', { class: 'text-sm text-slate-600' }, 'One row per electricity connection (' + state.profile.connections + ' rows). Saved profiles are already filled in. The Guide sheet lists what each column takes.'),
          h('button', { class: 'btn btn-primary', type: 'button', onclick: downloadTemplate }, icon('doc', 'size-4'), 'Download template (.xlsx)'))),
        card('2 · Upload the filled file', 'upload', null, h('div', null,
          h('label', { for: 'bulk_file', class: 'flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center transition hover:border-sky-400 hover:bg-sky-50/50' },
            icon('upload', 'size-7 text-sky-700'), fileName, h('span', { class: 'text-xs text-slate-500' }, 'Excel (.xlsx) or CSV · max 5 MB'), file),
          h('p', { class: 'mt-2 text-xs text-slate-500' }, 'Rows are checked here first; nothing is saved until you press Save.')))),
      err,
      results,
      actionBar(h('button', { class: 'btn btn-secondary mr-auto', type: 'button', onclick: back }, 'Cancel'), saveBtn));
  }

  /* ================= step 3 · review & submit ================= */
  function reviewView() {
    const p = state.profile, n = p.connections, submitted = isLocked();
    const list = [];
    for (let i = 1; i <= n; i++) list.push({ seq: i, c: state.facilities[i] || null });
    const missing = list.filter(x => !x.c).map(x => x.seq);
    const withBill = list.filter(x => x.c && x.c.bill_file_name).length;
    const unlinked = S.facilityTypes.filter(t => p.counts[t.key] > 0 && !linkedTo(t.key));
    const outdated = list.filter(x => needsUpdate(x.c)).map(x => x.seq);
    const ready = n > 0 && missing.length === 0 && outdated.length === 0 && unlinked.length === 0;
    const saved = list.filter(x => x.c).map(x => x.c);
    const sum = k => saved.reduce((s, c) => s + (typeof c[k] === 'number' ? c[k] : 0), 0);

    /** One checklist line. A failing line can carry a fix (what to do) and buttons that take the user there. */
    const badItems = [];
    const check = (kind, text, fix, actions) => {
      const m = { ok: ['check', 'bg-emerald-100 text-emerald-700'], bad: ['close', 'bg-red-100 text-red-700'], warn: ['alert', 'bg-amber-100 text-amber-700'] }[kind];
      const cut = text.indexOf(' · ');   // "Heading · answer": heading on its own line, answer below
      const head = cut < 0 ? text : text.slice(0, cut), answer = cut < 0 ? '' : text.slice(cut + 3);
      const li = h('li', { class: 'check-item flex items-start gap-3 py-2.5' },
        h('span', { class: 'grid size-6 shrink-0 place-items-center rounded-full ' + m[1] }, icon(m[0], 'size-3.5')),
        h('div', { class: 'min-w-0 flex-1' },
          h('p', { class: 'text-sm font-semibold text-slate-900' }, head),
          answer ? h('p', { class: 'mt-0.5 text-sm text-slate-600' }, answer) : null,
          kind === 'bad' && fix ? h('p', { class: 'mt-1 text-xs text-slate-500' }, h('span', { class: 'font-semibold text-slate-700' }, 'How to fix: '), fix) : null,
          kind === 'bad' && actions && !submitted ? h('div', { class: 'mt-2 flex flex-wrap gap-2 print:hidden' },
            actions.map(([label, fn]) => h('button', { class: 'btn btn-secondary btn-sm', type: 'button', onclick: fn }, label))) : null));
      if (kind === 'bad') badItems.push(li);
      return li;
    };
    const firstOf = seqs => seqs.slice(0, 15).join(', ') + (seqs.length > 15 ? ' and ' + (seqs.length - 15) + ' more' : '');
    const checks = h('ul', { class: 'divide-y divide-slate-100' },
      check(p.updated_at && n > 0 ? 'ok' : 'bad', 'City profile · ' + plural(n, 'connection') + ', ' + plural(p.total_facilities, 'facility', 'facilities'),
        'Enter the number of electricity connections and the count of each facility type, then save.',
        [['Go to city profile', () => go('profile')]]),
      check(missing.length ? 'bad' : 'ok', missing.length ? 'Profile missing · Connection ' + firstOf(missing) : 'Consumption profiles · All saved',
        'Fill a consumption profile for each of these connections on the data sheet, or upload them all at once.',
        [['Add individually', () => openSheet(missing[0])], ['Bulk upload', () => go('bulk')]]),
      outdated.length ? check('bad', 'Needs update (new questions) · Connection ' + firstOf(outdated),
        'Open these connections and answer the new questions (Connection category and Solar installed), then save.',
        [['Open data sheet', () => openSheet(outdated[0])], ['Bulk upload', () => go('bulk')]]) : null,
      check(withBill ? 'ok' : 'warn', withBill ? 'Sample bills · attached for ' + withBill + ' of ' + plural(n, 'connection') : 'Sample bills · none uploaded yet (optional)'),
      unlinked.length ? check('bad', 'No connection linked · ' + unlinked.map(t => t.label).join(', '),
        'Each facility type in the city profile needs at least one connection. In "Facility types served", tick these types for the connections that supply them (one connection can serve several types). If a type does not exist, set its count to 0 in the city profile.',
        [['Make correction', () => go('consumption')]]) : null);
    const checklist = card('Checklist', 'badge', null, checks, 'px-5 py-2');

    /** Submit pressed while incomplete: bring the checklist into view and highlight what is left. */
    function showBlockers() {
      checklist.scrollIntoView({ behavior: 'smooth', block: 'start' });
      badItems.forEach(li => { li.classList.remove('check-flash'); void li.offsetWidth; li.classList.add('check-flash'); });
      toast('Not ready to submit. Fix ' + plural(badItems.length, 'item') + ' highlighted in the checklist.', 'error');
    }

    const facTable = h('div', { class: 'overflow-x-auto' }, h('table', { class: 'table' },
      h('thead', null, h('tr', null, h('th', null, 'Facility type'), h('th', { class: 'text-right' }, 'Facilities'), h('th', { class: 'text-right' }, 'Connections'))),
      h('tbody', null, S.facilityTypes.filter(t => p.counts[t.key] > 0).map(t => h('tr', null,
        h('td', null, h('span', { class: 'chip chip-sky mr-2' }, t.code), t.label),
        h('td', { class: 'text-right tabular-nums' }, p.counts[t.key]),
        h('td', { class: 'text-right tabular-nums' }, linkedTo(t.key))))),
      h('tfoot', null, h('tr', null, h('td', null, 'Total'), h('td', { class: 'text-right tabular-nums' }, p.total_facilities), h('td', { class: 'text-right tabular-nums' }, n)))));

    const connTable = h('div', { class: 'overflow-x-auto' }, h('table', { class: 'table min-w-[52rem]' },
      h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'Facility type'), h('th', null, 'Facility name'), h('th', null, 'Consumer no.'),
        h('th', { class: 'text-right' }, 'kVAh / month'), h('th', { class: 'text-right' }, 'Bill / month'), h('th', null, 'Sample bill'),
        submitted ? null : h('th', { class: 'print:hidden' }))),
      h('tbody', null, list.map(({ seq, c }) => h('tr', null,
        h('td', { class: 'tabular-nums' }, seq),
        h('td', null, c ? h('div', { class: 'flex flex-wrap gap-1' }, S.parseTypes(c.facility_types).map(typeOf).filter(Boolean).map(t => h('span', { class: 'chip chip-sky', title: t.label }, t.code)))
          : h('span', { class: 'chip chip-red' }, 'Not filled')),
        h('td', { class: 'font-medium text-slate-900' }, c ? c.facility_name : '–'),
        h('td', { class: 'tabular-nums' }, c ? c.consumer_no : '–'),
        h('td', { class: 'text-right tabular-nums' }, c ? num(c.avg_units_kvah) : '–'),
        h('td', { class: 'text-right tabular-nums' }, c ? inr(c.avg_bill_amount) : '–'),
        h('td', null, c && c.bill_file_name ? h('span', { class: 'chip chip-green' }, 'Attached') : '–'),
        submitted ? null : h('td', { class: 'text-right print:hidden' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => openSheet(seq) }, c ? 'Edit' : 'Fill'))))),
      h('tfoot', null, h('tr', null, h('td'), h('td', null, 'Total'), h('td'), h('td'),
        h('td', { class: 'text-right tabular-nums' }, num(sum('avg_units_kvah'))),
        h('td', { class: 'text-right tabular-nums' }, inr(sum('avg_bill_amount'))), h('td'), submitted ? null : h('td', { class: 'print:hidden' })))));

    let action;
    if (submitted) {
      const row = (k, v) => h('div', null, h('dt', { class: 'text-xs text-slate-500' }, k), h('dd', { class: 'mt-0.5 text-sm font-semibold text-slate-900' }, v));
      action = h('section', { class: 'card overflow-hidden' },
        h('div', { class: 'flex flex-wrap items-center justify-between gap-4 bg-sky-950 px-6 py-5 text-white' },
          h('div', null, h('p', { class: 'text-xs font-medium uppercase tracking-wider text-sky-400' }, 'Acknowledgement'),
            h('p', { class: 'mt-1 font-mono text-xl font-semibold tracking-wide sm:text-2xl' }, p.submission_ref)),
          h('button', { class: 'btn bg-white text-sky-900 hover:bg-sky-50 print:hidden', type: 'button', onclick: () => window.print() }, icon('print', 'size-4'), 'Print / PDF')),
        h('dl', { class: 'grid gap-5 p-6 sm:grid-cols-2 lg:grid-cols-4' },
          row('ULB', p.ulb_name + ' (Class ' + p.ulb_class + ')'),
          row('Submitted on', fmtDate(p.submitted_at)),
          row('Submitted by', p.submitter_name + ', ' + p.submitter_designation),
          row('Connections / facilities', n + ' / ' + p.total_facilities)));
    } else if (state.user.admin) {
      action = card('Declaration', 'badge', null,
        h('p', { class: 'flex items-center gap-2 text-sm text-slate-600' }, icon('key', 'size-4 text-amber-700'),
          'Admin view: the final submission must be made by ' + p.ulb_name + ' when signed in with its own password.'));
    } else {
      const nameIn = h('input', { id: 'sub_name', class: 'input', type: 'text', maxlength: 80, autocomplete: 'name' });
      const desigIn = h('input', { id: 'sub_desig', class: 'input', type: 'text', maxlength: 80, autocomplete: 'organization-title' });
      const decl = h('input', { type: 'checkbox', id: 'sub_decl', class: 'mt-0.5 size-4 shrink-0 rounded accent-sky-800' });
      const err = h('p', { class: 'form-error', role: 'alert' });
      const btn = h('button', { class: 'btn btn-primary', type: 'submit', 'aria-disabled': String(!ready),
        title: ready ? '' : 'Complete the checklist first' }, 'Submit final data');
      const form = h('form', { class: 'space-y-5', novalidate: true },
        h('div', { class: 'grid gap-x-5 gap-y-4 sm:grid-cols-2' },
          h('div', null, h('label', { class: 'label', for: 'sub_name' }, 'Officer name'), nameIn),
          h('div', null, h('label', { class: 'label', for: 'sub_desig' }, 'Designation'), desigIn)),
        h('label', { for: 'sub_decl', class: 'flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700' }, decl,
          'I confirm the information is correct as per the electricity bills and records of ' + p.ulb_name + '.'),
        err,
        h('div', { class: 'flex flex-wrap items-center justify-end gap-3' },
          h('span', { class: 'mr-auto flex items-center gap-1.5 text-xs text-slate-500' }, icon('lock', 'size-4'), 'Data is locked after submission'),
          btn));
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        err.textContent = '';
        if (!ready) return showBlockers();
        if (nameIn.value.trim().length < 3) { showError(err, 'Enter the officer name.'); nameIn.focus(); return; }
        if (desigIn.value.trim().length < 2) { showError(err, 'Enter the designation.'); desigIn.focus(); return; }
        if (!decl.checked) { showError(err, 'Tick the declaration.'); return; }
        if (!confirm('Submit final data for ' + p.ulb_name + '? It will be locked.')) return;
        busy(btn, true, 'Submitting…');
        try {
          state.profile = await Api.call('submit', { name: nameIn.value.trim(), designation: desigIn.value.trim(), declaration: true });
          toast('Submitted · Ref. ' + state.profile.submission_ref, 'ok');
          renderApp();
        } catch (e) { busy(btn, false); handleError(e, err); }
      });
      action = card('Declaration', 'badge', null, form);
    }

    return h('div', { class: 'space-y-6' },
      pageHead(submitted ? 'Final submission' : 'Review & submit', p.ulb_name,
        submitted ? h('span', { class: 'chip chip-green text-sm' }, icon('check', 'size-3.5'), 'Submitted')
          : h('span', { class: 'chip text-sm ' + (ready ? 'chip-green' : 'chip-amber') }, ready ? 'Ready to submit' : 'Incomplete')),
      submitted ? action : null,
      submitted ? card('City profile', 'building', null, facTable, 'p-2')
        : h('div', { class: 'grid items-start gap-6 lg:grid-cols-2' }, checklist, card('City profile', 'building', null, facTable, 'p-2')),
      card('Electricity connections', 'bolt', null, connTable, 'p-2'),
      submitted ? null : action);
  }

  /* ================= change password ================= */
  function passwordView() {
    const mk = (id, label, ac) => {
      const input = h('input', { id, class: 'input', type: 'password', autocomplete: ac, maxlength: 128, required: true });
      return { input, wrap: h('div', null, h('label', { class: 'label', for: id }, label), input) };
    };
    const cur = mk('pw_cur', 'Current password', 'current-password');
    const nxt = mk('pw_new', 'New password', 'new-password');
    const rep = mk('pw_rep', 'Confirm new password', 'new-password');
    const err = h('p', { class: 'form-error', role: 'alert' });
    const btn = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Update password');
    const form = h('form', { class: 'space-y-4', novalidate: true }, cur.wrap, nxt.wrap, rep.wrap,
      h('p', { class: 'text-xs text-slate-500' }, 'Minimum 10 characters. Other sessions will be signed out.'),
      err,
      h('div', { class: 'flex justify-end gap-2' }, h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => go(landing()) }, 'Cancel'), btn));
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      err.textContent = '';
      const a = cur.input.value, b = nxt.input.value, c = rep.input.value;
      if (!a || !b) { showError(err, 'Fill in all fields.'); return; }
      if (b.length < 10) { showError(err, 'Use at least 10 characters.'); return; }
      if (b !== c) { showError(err, 'New passwords do not match.'); return; }
      if (b === a) { showError(err, 'Choose a different password.'); return; }
      busy(btn, true, 'Updating…');
      try {
        await Api.changePassword(a, b);
        toast('Password updated.', 'ok');
        go(landing());
      } catch (e) {
        busy(btn, false);
        if (e.code === 'AUTH' && /session/i.test(e.message)) return handleError(e);
        showError(err, e.message);
      }
    });
    return h('div', null, pageHead('Change password'), h('div', { class: 'max-w-md' }, card(null, null, null, form)));
  }

  function toBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = () => reject(new Error('Could not read the file.'));
      r.readAsDataURL(file);
    });
  }

  boot();
})();
