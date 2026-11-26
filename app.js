'use strict';

/* =========================================================
   Parlo — application d'apprentissage des langues
   ========================================================= */

const STORE = 'parlo-v1';
const HEART_MAX = 5;
const HEART_REGEN_MS = 20 * 60 * 1000;
const LESSON_LEN = 10;

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');

/* ---------- Utilitaires ---------- */
const pad = n => String(n).padStart(2, '0');
const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dateKey(new Date());
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a).slice(0, n);
const pick = a => a[Math.random() * a.length | 0];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uniq = a => [...new Set(a)];

const tokens = s => s.split(/\s+/).map(w => w.replace(/^[¿¡"«»(]+|[.,!?;:"«»)]+$/g, '')).filter(Boolean);
const norm = s => s.toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}' -]/gu, ' ').replace(/\s+/g, ' ').trim();
const loose = s => norm(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/-/g, ' ');
const noArticle = s => s.replace(/^(the|a|an|el|la|los|las|un|una|le|les|une)\s+/, '').replace(/^l'/, '');

/* ---------- État persistant ---------- */
const defaults = () => ({
  course: null, progress: {}, xp: 0, goal: 20, streak: 0, lastDay: null,
  history: {}, hearts: HEART_MAX, heartsTs: Date.now(), sound: true, onboarded: false
});
let S = load();
function load() {
  try { return Object.assign(defaults(), JSON.parse(localStorage.getItem(STORE)) || {}); }
  catch (e) { return defaults(); }
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } }

function regenHearts() {
  if (S.hearts >= HEART_MAX) { S.heartsTs = Date.now(); return; }
  const n = Math.floor((Date.now() - S.heartsTs) / HEART_REGEN_MS);
  if (n > 0) {
    S.hearts = Math.min(HEART_MAX, S.hearts + n);
    S.heartsTs = S.hearts >= HEART_MAX ? Date.now() : S.heartsTs + n * HEART_REGEN_MS;
    save();
  }
}
function nextHeartIn() {
  const ms = HEART_REGEN_MS - (Date.now() - S.heartsTs);
  const m = Math.max(0, Math.ceil(ms / 60000));
  return `${m} min`;
}
function currentStreak() {
  if (!S.lastDay) return 0;
  return dayDiff(S.lastDay, today()) > 1 ? 0 : S.streak;
}
const todayXP = () => S.history[today()] || 0;

function addXP(xp) {
  S.xp += xp;
  const t = today();
  S.history[t] = (S.history[t] || 0) + xp;
  let extended = false;
  if (S.lastDay !== t) {
    S.streak = (S.lastDay && dayDiff(S.lastDay, t) === 1) ? S.streak + 1 : 1;
    S.lastDay = t;
    extended = true;
  }
  save();
  return extended;
}

/* ---------- Cours ---------- */
const C = () => COURSES[S.course];
const P = () => S.progress[S.course] || (S.progress[S.course] = {});

function nodes(course = C()) {
  const out = [];
  course.units.forEach((u, ui) => {
    u.lessons.forEach((l, li) => out.push({ u: ui, l: li, key: `${ui}-${li}`, type: 'lesson', title: l.title, icon: l.icon }));
    out.push({ u: ui, l: null, key: `${ui}-r`, type: 'review', title: `Révision : ${u.title}`, icon: '🏆' });
  });
  return out;
}
function nodeState(list, i) {
  const p = P();
  if (p[list[i].key]) return 'done';
  if (i === 0 || p[list[i - 1].key]) return 'current';
  return 'locked';
}
function allWords(course = C()) {
  return course.units.flatMap(u => u.lessons.flatMap(l => l.words));
}
function allSentences(course = C()) {
  return course.units.flatMap(u => u.lessons.flatMap(l => l.sentences));
}
function contentFor(node) {
  const unit = C().units[node.u];
  if (node.type === 'lesson') return unit.lessons[node.l];
  return { words: unit.lessons.flatMap(l => l.words), sentences: unit.lessons.flatMap(l => l.sentences) };
}
function learnedWords(code = S.course) {
  const p = S.progress[code] || {};
  const course = COURSES[code];
  let n = 0;
  course.units.forEach((u, ui) => u.lessons.forEach((l, li) => { if (p[`${ui}-${li}`]) n += l.words.length; }));
  return n;
}
function completedCount(code = S.course) {
  return Object.keys(S.progress[code] || {}).length;
}

/* ---------- Son & voix ---------- */
let actx;
function tone(freqs, dur = 0.12, type = 'sine', vol = 0.15) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    let t = actx.currentTime;
    freqs.forEach(f => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + dur + 0.02);
      t += dur * 0.85;
    });
  } catch (e) { /* audio indisponible */ }
}
const sfx = {
  ok: () => tone([659, 988], 0.11),
  bad: () => tone([233, 185], 0.16, 'triangle', 0.2),
  win: () => tone([523, 659, 784, 1047], 0.13),
  tap: () => tone([520], 0.04, 'sine', 0.06)
};

const canSpeak = 'speechSynthesis' in window;
function speak(text, slow = false) {
  if (!canSpeak || !S.sound) return;
  const lang = C().lang;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = slow ? 0.55 : 0.95;
  const voices = speechSynthesis.getVoices();
  const v = voices.find(v => v.lang.replace('_', '-') === lang) || voices.find(v => v.lang.startsWith(lang.slice(0, 2)));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
if (canSpeak) speechSynthesis.getVoices();

/* ---------- Composants ---------- */
const MASCOT = `
<svg class="mascot" viewBox="0 0 120 120" aria-hidden="true">
  <ellipse cx="60" cy="112" rx="30" ry="5" fill="rgba(0,0,0,.12)"/>
  <path d="M38 96 Q30 110 44 108 L52 100Z" fill="#2f9e44"/>
  <path d="M82 96 Q90 110 76 108 L68 100Z" fill="#2f9e44"/>
  <ellipse cx="60" cy="70" rx="32" ry="36" fill="#40c057"/>
  <ellipse cx="60" cy="80" rx="20" ry="22" fill="#d3f9d8"/>
  <path d="M28 66 Q14 84 30 96 Q34 80 36 70Z" fill="#2f9e44"/>
  <path d="M92 66 Q106 84 90 96 Q86 80 84 70Z" fill="#2f9e44"/>
  <path d="M44 22 Q52 6 62 18 Q70 4 76 22" fill="#ff6b6b"/>
  <circle cx="47" cy="52" r="11" fill="#fff"/><circle cx="73" cy="52" r="11" fill="#fff"/>
  <circle cx="49" cy="53" r="5.5" fill="#1b1b2f"/><circle cx="71" cy="53" r="5.5" fill="#1b1b2f"/>
  <circle cx="51" cy="51" r="1.8" fill="#fff"/><circle cx="73" cy="51" r="1.8" fill="#fff"/>
  <path d="M52 62 Q60 58 68 62 Q66 78 60 80 Q54 78 52 62Z" fill="#fab005"/>
  <path d="M53 66 Q60 70 67 66" stroke="#e67700" stroke-width="2" fill="none"/>
</svg>`;

const ICON_SPEAKER = `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M3 10v4a1 1 0 0 0 1 1h3l4 4V5L7 9H4a1 1 0 0 0-1 1Zm13.5 2A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4ZM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6Z"/></svg>`;
const ICON_TURTLE = `<span aria-hidden="true" style="font-size:20px">🐢</span>`;

function topbar() {
  regenHearts();
  const c = C();
  return `
  <header class="topbar">
    <button class="chip" data-act="course" title="Changer de langue"><span class="flag">${c.flag}</span></button>
    <div class="chip ${currentStreak() ? 'fire' : 'off'}" title="Série de jours">🔥 <b>${currentStreak()}</b></div>
    <div class="chip xp" title="XP total">⚡ <b>${S.xp}</b></div>
    <button class="chip heart" data-act="hearts" title="Cœurs">❤️ <b>${S.hearts}</b></button>
  </header>`;
}

function navbar(active) {
  const items = [['home', '🏠', 'Apprendre'], ['practice', '🏋️', 'Entraînement'], ['profile', '👤', 'Profil']];
  return `<nav class="navbar">${items.map(([k, i, t]) =>
    `<button class="nav-item ${active === k ? 'active' : ''}" data-nav="${k}"><span>${i}</span><small>${t}</small></button>`).join('')}</nav>`;
}

function goalCard() {
  const x = todayXP(), g = S.goal, pct = Math.min(100, Math.round(x / g * 100));
  return `
  <section class="card goal">
    <div class="ring" style="--p:${pct}"><span>${pct >= 100 ? '✓' : pct + '%'}</span></div>
    <div>
      <h3>Objectif du jour</h3>
      <p>${x} / ${g} XP ${pct >= 100 ? '— bravo, objectif atteint !' : ''}</p>
    </div>
  </section>`;
}

function modal(html, onMount) {
  const m = document.createElement('div');
  m.className = 'modal-bg';
  m.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
  document.body.appendChild(m);
  onMount && onMount(m);
  return m;
}

function heartsModal() {
  regenHearts();
  modal(`
    <h2>❤️ Cœurs : ${S.hearts} / ${HEART_MAX}</h2>
    <p>Chaque erreur dans une leçon coûte un cœur. ${S.hearts < HEART_MAX ? `Prochain cœur dans <b>${nextHeartIn()}</b>.` : 'Tes cœurs sont au maximum !'}</p>
    <p>Fais un <b>entraînement</b> pour regagner un cœur sans risque.</p>
    <div class="row">
      <button class="btn ghost" data-close>Fermer</button>
      <button class="btn" data-close data-go="practice">S'entraîner</button>
    </div>`, m => {
    const b = m.querySelector('[data-go]');
    b && b.addEventListener('click', () => startPractice());
  });
}

function courseModal() {
  modal(`
    <h2>Choisis une langue</h2>
    <div class="course-list">
      ${Object.entries(COURSES).map(([k, c]) => `
        <button class="course-opt ${k === S.course ? 'sel' : ''}" data-c="${k}">
          <span class="flag big">${c.flag}</span>
          <span><b>${c.name}</b><small>${completedCount(k)} leçons terminées</small></span>
        </button>`).join('')}
    </div>
    <button class="btn ghost" data-close>Fermer</button>`, m => {
    m.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
      S.course = b.dataset.c; save(); m.remove(); renderHome();
    }));
  });
}

function bindShell(root = app) {
  root.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.nav;
    if (k === 'home') renderHome();
    else if (k === 'profile') renderProfile();
    else if (k === 'practice') renderPracticeHub();
  }));
  const cb = root.querySelector('[data-act="course"]');
  cb && cb.addEventListener('click', courseModal);
  const hb = root.querySelector('[data-act="hearts"]');
  hb && hb.addEventListener('click', heartsModal);
}

/* ---------- Écran d'accueil (onboarding) ---------- */
function renderOnboarding(step = 1) {
  if (step === 1) {
    app.innerHTML = `
    <main class="onboard">
      ${MASCOT}
      <h1>Bienvenue sur <span class="brand">Parlo</span> !</h1>
      <p class="lead">Apprends une langue quelques minutes par jour, en jouant.</p>
      <h2>Quelle langue veux-tu apprendre ?</h2>
      <div class="course-list">
        ${Object.entries(COURSES).map(([k, c]) => `
          <button class="course-opt" data-c="${k}">
            <span class="flag big">${c.flag}</span>
            <span><b>${c.name}</b><small>${c.units.length} unités · ${allWords(c).length} mots</small></span>
          </button>`).join('')}
      </div>
    </main>`;
    app.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
      S.course = b.dataset.c; save(); renderOnboarding(2);
    }));
  } else {
    const goals = [[10, 'Détente', '5 min / jour'], [20, 'Régulier', '10 min / jour'], [30, 'Sérieux', '15 min / jour'], [50, 'Intense', '20 min / jour']];
    app.innerHTML = `
    <main class="onboard">
      ${MASCOT}
      <h2>Quel est ton objectif quotidien ?</h2>
      <div class="goal-list">
        ${goals.map(([x, t, d]) => `
          <button class="goal-opt ${x === S.goal ? 'sel' : ''}" data-g="${x}"><b>${t}</b><span>${d}</span><em>${x} XP</em></button>`).join('')}
      </div>
      <button class="btn wide" id="go">C'est parti !</button>
    </main>`;
    app.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => {
      S.goal = +b.dataset.g;
      app.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('sel', x === b));
    }));
    $('#go').addEventListener('click', () => { S.onboarded = true; save(); renderHome(); });
  }
}

/* ---------- Parcours ---------- */
const ZIGZAG = [0, 45, 75, 45, 0, -45, -75, -45];

function renderHome() {
  if (!S.course || !S.onboarded) return renderOnboarding(S.course ? 2 : 1);
  const c = C();
  const list = nodes();
  let html = '', idx = 0, currentIdx = -1;

  c.units.forEach((u, ui) => {
    const unitNodes = list.filter(n => n.u === ui);
    const doneInUnit = unitNodes.filter(n => P()[n.key]).length;
    html += `
      <section class="unit">
        <div class="unit-head" style="--uc:${u.color}">
          <div><small>Unité ${ui + 1}</small><h2>${esc(u.title)}</h2><p>${esc(u.desc)}</p></div>
          <div class="unit-count">${doneInUnit}/${unitNodes.length}</div>
        </div>
        <div class="path">`;
    unitNodes.forEach((n, k) => {
      const st = nodeState(list, idx);
      if (st === 'current' && currentIdx < 0) currentIdx = idx;
      const x = ZIGZAG[k % ZIGZAG.length];
      const times = P()[n.key] || 0;
      html += `
        <div class="node-wrap" style="--x:${x}px">
          ${st === 'current' ? '<div class="bubble">COMMENCER</div>' : ''}
          <button class="node ${st} n-${n.type}" style="--uc:${u.color}" data-i="${idx}" aria-label="${esc(n.title)}">
            <span>${st === 'locked' ? '🔒' : st === 'done' && n.type === 'lesson' ? '✓' : n.icon}</span>
            ${times > 1 ? `<i class="badge">×${times}</i>` : ''}
          </button>
        </div>`;
      idx++;
    });
    html += `</div></section>`;
  });

  const finished = list.every(n => P()[n.key]);
  app.innerHTML = `
    ${topbar()}
    <div class="layout">
      <main class="main">
        <div class="mobile-only">${goalCard()}</div>
        ${html}
        ${finished ? `<div class="card done-all">${MASCOT}<h3>Tu as terminé le cours ${esc(c.name)} ! 🎉</h3><p>Continue à t'entraîner pour garder tes acquis.</p></div>` : ''}
      </main>
      <aside class="side">
        ${goalCard()}
        <section class="card">
          <h3>${c.flag} ${esc(c.name)}</h3>
          <p>${completedCount()} / ${list.length} leçons · ${learnedWords()} mots appris</p>
          <div class="bar"><i style="width:${Math.round(completedCount() / list.length * 100)}%"></i></div>
        </section>
        <section class="card tip">${MASCOT}<p>Astuce : touche les mots dans les exercices pour les entendre prononcés.</p></section>
      </aside>
    </div>
    ${navbar('home')}`;

  bindShell();
  app.querySelectorAll('.node').forEach(b => b.addEventListener('click', () => openNode(list, +b.dataset.i, b)));
  const cur = app.querySelector('.node.current');
  if (cur) cur.scrollIntoView({ block: 'center' });
}

function openNode(list, i, el) {
  const n = list[i], st = nodeState(list, i);
  document.querySelectorAll('.pop').forEach(p => p.remove());
  const pop = document.createElement('div');
  pop.className = 'pop';
  const u = C().units[n.u];
  pop.style.setProperty('--uc', st === 'locked' ? '#adb5bd' : u.color);
  if (st === 'locked') {
    pop.innerHTML = `<b>${esc(n.title)}</b><p>Termine les leçons précédentes pour débloquer celle-ci.</p>`;
  } else {
    const c = contentFor(n);
    pop.innerHTML = `
      <b>${esc(n.title)}</b>
      <p>${n.type === 'review' ? 'Révise toute l\'unité · +20 XP' : `${c.words.map(w => esc(w[0])).join(', ')}`}</p>
      <button class="btn light">${st === 'done' ? 'Refaire +' + (n.type === 'review' ? 20 : 15) + ' XP' : 'Commencer +' + (n.type === 'review' ? 20 : 15) + ' XP'}</button>`;
    pop.querySelector('button').addEventListener('click', () => {
      regenHearts();
      if (S.hearts <= 0) { pop.remove(); return heartsModal(); }
      startLesson(n);
    });
  }
  el.parentElement.appendChild(pop);
  setTimeout(() => {
    const close = e => { if (!pop.contains(e.target) && e.target !== el) { pop.remove(); document.removeEventListener('click', close); } };
    document.addEventListener('click', close);
  });
}

/* ---------- Entraînement ---------- */
function practiceContent() {
  const list = nodes();
  const done = list.filter(n => n.type === 'lesson' && P()[n.key]);
  const src = done.length ? done : [list[0]];
  const contents = src.map(contentFor);
  return { words: contents.flatMap(c => c.words), sentences: contents.flatMap(c => c.sentences), any: done.length > 0 };
}

function renderPracticeHub() {
  if (!S.course) return renderOnboarding();
  const pc = practiceContent();
  app.innerHTML = `
    ${topbar()}
    <div class="layout single">
      <main class="main">
        <section class="card hero">
          ${MASCOT}
          <div>
            <h2>Entraînement</h2>
            <p>Révise les mots et phrases des leçons déjà terminées. Pas de perte de cœurs, et tu en regagnes un à la fin !</p>
            <button class="btn" id="go-practice">Commencer +10 XP</button>
          </div>
        </section>
        <section class="card">
          <h3>Mots à réviser (${uniq(pc.words.map(w => w[0])).length})</h3>
          ${pc.any ? '' : '<p class="muted">Tu n\'as encore terminé aucune leçon : l\'entraînement utilisera la première leçon.</p>'}
          <div class="wordlist">
            ${pc.words.map(w => `<button class="word" data-say="${esc(w[0])}"><b>${esc(w[0])}</b><span>${esc(w[1])}</span></button>`).join('')}
          </div>
        </section>
      </main>
    </div>
    ${navbar('practice')}`;
  bindShell();
  window.scrollTo(0, 0);
  $('#go-practice').addEventListener('click', startPractice);
  app.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', () => speak(b.dataset.say)));
}

/* ---------- Profil ---------- */
function renderProfile() {
  if (!S.course) return renderOnboarding();
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
  const vals = days.map(d => S.history[dateKey(d)] || 0);
  const max = Math.max(S.goal, ...vals);
  const dn = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const totalLessons = Object.keys(COURSES).reduce((a, k) => a + completedCount(k), 0);
  const totalWords = Object.keys(COURSES).reduce((a, k) => a + learnedWords(k), 0);

  app.innerHTML = `
    ${topbar()}
    <div class="layout single">
      <main class="main">
        <section class="card profile-head">
          ${MASCOT}
          <div><h2>Ton profil</h2><p>Apprend : ${Object.keys(S.progress).filter(k => completedCount(k)).map(k => COURSES[k].flag + ' ' + COURSES[k].name).join(', ') || C().flag + ' ' + C().name}</p></div>
        </section>
        <section class="stats">
          <div class="stat"><span>🔥</span><b>${currentStreak()}</b><small>jours de série</small></div>
          <div class="stat"><span>⚡</span><b>${S.xp}</b><small>XP au total</small></div>
          <div class="stat"><span>📘</span><b>${totalLessons}</b><small>leçons terminées</small></div>
          <div class="stat"><span>💬</span><b>${totalWords}</b><small>mots appris</small></div>
        </section>
        <section class="card">
          <h3>Cette semaine</h3>
          <p>Objectif : ${S.goal} XP par jour · les jours dorés sont atteints.</p>
          <div class="chart" role="img" aria-label="XP gagnés sur les 7 derniers jours">
            ${vals.map((v, i) => `
              <div class="col ${i === 6 ? 'today' : ''}">
                <em>${v || ''}</em>
                <div class="track"><i style="height:${Math.max(3, v / max * 100)}%" class="${v >= S.goal ? 'met' : ''}"></i></div>
                <small>${dn[days[i].getDay()]}</small>
              </div>`).join('')}
          </div>
        </section>
        <section class="card">
          <h3>Réglages</h3>
          <label class="setting">Objectif quotidien
            <select id="goal">${[10, 20, 30, 50].map(g => `<option value="${g}" ${g === S.goal ? 'selected' : ''}>${g} XP</option>`).join('')}</select>
          </label>
          <label class="setting">Sons et voix
            <input type="checkbox" id="sound" ${S.sound ? 'checked' : ''} class="switch">
          </label>
          <div class="row">
            <button class="btn ghost" data-act="course">Changer de langue</button>
            <button class="btn danger ghost" id="reset">Réinitialiser</button>
          </div>
        </section>
      </main>
    </div>
    ${navbar('profile')}`;
  bindShell();
  window.scrollTo(0, 0);
  $('#goal').addEventListener('change', e => { S.goal = +e.target.value; save(); renderProfile(); });
  $('#sound').addEventListener('change', e => { S.sound = e.target.checked; save(); });
  $('#reset').addEventListener('click', () => {
    modal(`<h2>Tout réinitialiser ?</h2><p>Ta progression, tes XP et ta série seront effacés.</p>
      <div class="row"><button class="btn ghost" data-close>Annuler</button><button class="btn danger" id="confirm-reset">Effacer</button></div>`,
      m => m.querySelector('#confirm-reset').addEventListener('click', () => {
        S = defaults(); save(); m.remove(); renderOnboarding();
      }));
  });
}

/* =========================================================
   Leçons
   ========================================================= */
let L = null;

function makeExercises(content, n) {
  const course = C();
  const poolWords = allWords(course);
  const poolSent = allSentences(course);
  const words = shuffle(content.words);
  const sents = shuffle(content.sentences);
  const ex = [];

  const otherWords = (w, key) => sample(uniq(poolWords.filter(x => x[key] !== w[key]).map(x => x[key])), 3);
  const distractTokens = (sentence, idx) => {
    const own = new Set(tokens(sentence).map(t => t.toLowerCase()));
    const pool = uniq(poolSent.flatMap(s => tokens(s[idx])).filter(t => !own.has(t.toLowerCase())));
    return sample(pool, Math.min(4, Math.max(2, Math.round(own.size / 2))));
  };

  // Paires à associer
  if (words.length >= 4) ex.push({ type: 'match', pairs: sample(words, Math.min(5, words.length)) });

  // Phrases
  sents.forEach((s, i) => {
    const kind = ['build', 'buildFr', 'listenBuild'][i % 3];
    if (kind === 'build') ex.push({ type: 'build', show: s[1], showLang: 'fr', answer: tokens(s[0]), extra: distractTokens(s[0], 0), full: s[0], speakAfter: s[0] });
    if (kind === 'buildFr') ex.push({ type: 'build', show: s[0], showLang: 'target', answer: tokens(s[1]), extra: distractTokens(s[1], 1), full: s[1], speakAfter: s[0] });
    if (kind === 'listenBuild' && canSpeak) ex.push({ type: 'build', listen: true, show: s[0], answer: tokens(s[0]), extra: distractTokens(s[0], 0), full: s[0], speakAfter: s[0] });
    else if (kind === 'listenBuild') ex.push({ type: 'build', show: s[1], showLang: 'fr', answer: tokens(s[0]), extra: distractTokens(s[0], 0), full: s[0], speakAfter: s[0] });
  });

  // Mots
  const wordKinds = canSpeak ? ['choice', 'choiceFr', 'listen', 'type'] : ['choice', 'choiceFr', 'type'];
  words.forEach((w, i) => {
    const kind = wordKinds[i % wordKinds.length];
    if (kind === 'choice') ex.push({ type: 'choice', q: `Comment dit-on « ${w[1]} » ?`, options: shuffle([w[0], ...otherWords(w, 0)]), answer: w[0], target: true });
    if (kind === 'choiceFr') ex.push({ type: 'choice', q: 'Que signifie ce mot ?', word: w[0], options: shuffle([w[1], ...otherWords(w, 1)]), answer: w[1], target: false });
    if (kind === 'listen') ex.push({ type: 'choice', q: 'Qu\'entends-tu ?', listen: w[0], options: shuffle([w[0], ...otherWords(w, 0)]), answer: w[0], target: true });
    if (kind === 'type') ex.push({ type: 'type', q: `Écris en ${course.name.toLowerCase()}`, show: w[1], answers: [w[0], ...(w[2] || [])] });
  });

  // Sélection : on garde le match et un bon mélange
  const match = ex.filter(e => e.type === 'match');
  const rest = shuffle(ex.filter(e => e.type !== 'match'));
  const builds = rest.filter(e => e.type === 'build');
  const others = rest.filter(e => e.type !== 'build');
  const nb = Math.min(builds.length, Math.ceil((n - match.length) * 0.4));
  let chosen = [...builds.slice(0, nb), ...others.slice(0, n - match.length - nb)];
  if (chosen.length < n - match.length) chosen = chosen.concat(builds.slice(nb, nb + (n - match.length - chosen.length)));
  chosen = shuffle(chosen);
  // Le match en milieu de leçon
  if (match.length) chosen.splice(Math.min(3, chosen.length), 0, match[0]);
  return chosen;
}

function startLesson(node) {
  const content = contentFor(node);
  const n = node.type === 'review' ? LESSON_LEN + 2 : LESSON_LEN;
  beginSession({ node, mode: 'lesson', queue: makeExercises(content, n) });
}
function startPractice() {
  const pc = practiceContent();
  beginSession({ node: null, mode: 'practice', queue: makeExercises(pc, LESSON_LEN) });
}

function beginSession({ node, mode, queue }) {
  window.scrollTo(0, 0);
  L = { node, mode, queue, total: queue.length, correct: 0, mistakes: 0, combo: 0, maxCombo: 0, start: Date.now(), cur: null, phase: 'answer' };
  app.innerHTML = `
    <div class="lesson">
      <header class="lesson-top">
        <button class="icon-btn" id="quit" aria-label="Quitter">✕</button>
        <div class="progress"><i id="pbar"></i><span id="combo"></span></div>
        <div class="chip heart">${mode === 'practice' ? '♾️' : '❤️ <b id="hearts">' + S.hearts + '</b>'}</div>
      </header>
      <main class="ex" id="ex"></main>
      <footer class="lesson-foot" id="foot">
        <div class="foot-inner">
          <div class="feedback" id="fb"></div>
          <div class="foot-btns">
            <button class="btn ghost" id="skip">Passer</button>
            <button class="btn" id="check" disabled>Vérifier</button>
          </div>
        </div>
      </footer>
    </div>`;
  $('#quit').addEventListener('click', () => {
    modal(`<h2>Quitter la leçon ?</h2><p>Ta progression dans cette leçon sera perdue.</p>
      <div class="row"><button class="btn ghost" id="q-yes">Quitter</button><button class="btn" data-close>Continuer</button></div>`,
      m => m.querySelector('#q-yes').addEventListener('click', () => { m.remove(); endSessionCleanup(); renderHome(); }));
  });
  $('#check').addEventListener('click', onMainButton);
  $('#skip').addEventListener('click', () => { if (L.phase === 'answer') grade(false, true); });
  document.addEventListener('keydown', onKey);
  nextExercise();
}

function endSessionCleanup() {
  document.removeEventListener('keydown', onKey);
  if (canSpeak) speechSynthesis.cancel();
  L = null;
}

function onKey(e) {
  if (!L) return;
  if (document.querySelector('.modal-bg')) return;
  if (e.key === 'Enter') { e.preventDefault(); if (!$('#check').disabled) onMainButton(); return; }
  if (L.phase !== 'answer' || !L.cur) return;
  if (L.cur.onKey) L.cur.onKey(e);
}

function updateProgress() {
  $('#pbar').style.width = `${Math.round(L.correct / L.total * 100)}%`;
  const c = $('#combo');
  c.textContent = L.combo >= 3 ? `${L.combo} d'affilée !` : '';
  const h = $('#hearts');
  if (h) h.textContent = S.hearts;
}

function setReady(ok) { $('#check').disabled = !ok; }

function nextExercise() {
  if (L.phase === 'dead') return failSession();
  if (!L.queue.length) return finishSession();
  const ex = L.queue.shift();
  L.phase = 'answer';
  L.ex = ex;
  const foot = $('#foot');
  foot.className = 'lesson-foot';
  $('#fb').innerHTML = '';
  const btn = $('#check');
  btn.textContent = 'Vérifier';
  btn.disabled = true;
  $('#skip').style.visibility = ex.type === 'match' ? 'hidden' : 'visible';
  const box = $('#ex');
  box.innerHTML = '';
  box.classList.remove('enter'); void box.offsetWidth; box.classList.add('enter');
  L.cur = RENDER[ex.type](ex, box);
  updateProgress();
}

function onMainButton() {
  if (!L) return;
  if (L.phase === 'answer') {
    if (!L.cur.value()) return;
    const r = L.cur.check();
    grade(r.ok, false, r.note);
  } else {
    nextExercise();
  }
}

function grade(ok, skipped, note) {
  const ex = L.ex;
  L.phase = 'feedback';
  L.cur.lock && L.cur.lock();
  const foot = $('#foot');
  foot.className = 'lesson-foot ' + (ok ? 'ok' : 'bad');
  $('#skip').style.visibility = 'hidden';
  const btn = $('#check');
  btn.disabled = false;
  btn.textContent = 'Continuer';

  if (ok) {
    L.correct++; L.combo++; L.maxCombo = Math.max(L.maxCombo, L.combo);
    sfx.ok();
    const praise = pick(['Excellent !', 'Bravo !', 'Parfait !', 'Super !', 'Bien joué !', 'Génial !']);
    $('#fb').innerHTML = `<div class="fb-title">✔ ${praise}</div>${note ? `<div class="fb-body">${note}</div>` : ''}`;
    if (ex.speakAfter && ex.type === 'build') speak(ex.speakAfter);
  } else {
    L.mistakes++; L.combo = 0;
    sfx.bad();
    if (L.mode !== 'practice') {
      if (S.hearts === HEART_MAX) S.heartsTs = Date.now();
      S.hearts = Math.max(0, S.hearts - 1);
      save();
    }
    const correct = ex.type === 'build' ? ex.full : ex.type === 'type' ? ex.answers[0] : ex.answer;
    $('#fb').innerHTML = `<div class="fb-title">✘ ${skipped ? 'On verra ça plus tard' : 'Réponse correcte :'}</div><div class="fb-body">${esc(correct)}</div>`;
    L.queue.push(ex); // on le reverra en fin de leçon
    const h = $('.lesson-top .heart');
    if (h && L.mode !== 'practice') { h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake'); }
    if (L.mode !== 'practice' && S.hearts <= 0) {
      L.phase = 'dead';
    }
  }
  updateProgress();
  btn.focus();
}

function failSession() {
  const mode = L.mode;
  endSessionCleanup();
  app.innerHTML = `
    <main class="result">
      <div class="big-emoji">💔</div>
      <h1>Plus de cœurs !</h1>
      <p class="lead">Pas de panique : un cœur revient toutes les 20 minutes, ou fais un entraînement pour en regagner un tout de suite.</p>
      <div class="row">
        <button class="btn ghost" id="home">Retour</button>
        <button class="btn" id="practice">S'entraîner</button>
      </div>
    </main>`;
  $('#home').addEventListener('click', renderHome);
  $('#practice').addEventListener('click', startPractice);
}

function finishSession() {
  const { node, mode, mistakes, maxCombo, start, total } = L;
  endSessionCleanup();
  const perfect = mistakes === 0;
  let xp = mode === 'practice' ? 10 : node.type === 'review' ? 20 : 15;
  if (perfect) xp += 5;
  const before = todayXP();
  const extended = addXP(xp);
  const goalReached = before < S.goal && todayXP() >= S.goal;
  if (mode === 'lesson') P()[node.key] = (P()[node.key] || 0) + 1;
  if (mode === 'practice') { regenHearts(); S.hearts = Math.min(HEART_MAX, S.hearts + 1); }
  save();
  sfx.win();

  const secs = Math.round((Date.now() - start) / 1000);
  const acc = Math.round(total / (total + mistakes) * 100);
  app.innerHTML = `
    <main class="result">
      <div class="confetti" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => `<i style="--i:${i};--h:${(i * 47) % 360}"></i>`).join('')}</div>
      ${MASCOT}
      <h1>${perfect ? 'Leçon parfaite !' : mode === 'practice' ? 'Entraînement terminé !' : 'Leçon terminée !'}</h1>
      <div class="result-cards">
        <div class="rcard gold"><small>XP gagnés</small><b>⚡ ${xp}</b></div>
        <div class="rcard green"><small>Précision</small><b>🎯 ${acc}%</b></div>
        <div class="rcard blue"><small>Temps</small><b>⏱ ${Math.floor(secs / 60)}:${pad(secs % 60)}</b></div>
      </div>
      ${extended ? `<p class="streak-msg">🔥 Série : <b>${S.streak} jour${S.streak > 1 ? 's' : ''}</b> ! Reviens demain pour la prolonger.</p>` : ''}
      ${goalReached ? `<p class="streak-msg">🎯 Objectif du jour atteint !</p>` : ''}
      ${maxCombo >= 5 ? `<p class="muted">Meilleure série de bonnes réponses : ${maxCombo}</p>` : ''}
      ${mode === 'practice' ? `<p class="muted">+1 ❤️ récupéré</p>` : ''}
      <button class="btn wide" id="cont">Continuer</button>
    </main>`;
  $('#cont').addEventListener('click', renderHome);
  $('#cont').focus();
}

/* ---------- Rendu des exercices ---------- */
function speakBtn(text, big) {
  return `<button class="speak ${big ? 'big' : ''}" data-speak="${esc(text)}" aria-label="Écouter">${ICON_SPEAKER}</button>`;
}
function bindSpeak(root) {
  root.querySelectorAll('[data-speak]').forEach(b => b.addEventListener('click', () => speak(b.dataset.speak, b.dataset.slow === '1')));
}

const RENDER = {
  choice(ex, box) {
    let sel = null;
    box.innerHTML = `
      <h2 class="q">${esc(ex.q)}</h2>
      ${ex.listen ? `<div class="listen-row">${speakBtn(ex.listen, true)}<button class="speak slow" data-speak="${esc(ex.listen)}" data-slow="1" aria-label="Écouter lentement">${ICON_TURTLE}</button></div>` : ''}
      ${ex.word ? `<div class="prompt-word">${speakBtn(ex.word)}<span class="tword" data-speak="${esc(ex.word)}">${esc(ex.word)}</span></div>` : ''}
      <div class="options">
        ${ex.options.map((o, i) => `<button class="opt" data-v="${esc(o)}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join('')}
      </div>`;
    bindSpeak(box);
    const opts = [...box.querySelectorAll('.opt')];
    const choose = b => {
      sel = b.dataset.v;
      opts.forEach(o => o.classList.toggle('sel', o === b));
      sfx.tap();
      if (ex.target && !ex.listen) speak(sel);
      setReady(true);
    };
    opts.forEach(b => b.addEventListener('click', () => choose(b)));
    if (ex.listen) setTimeout(() => speak(ex.listen), 300);
    if (ex.word) setTimeout(() => speak(ex.word), 300);
    return {
      value: () => sel,
      check: () => ({ ok: sel === ex.answer }),
      lock: () => opts.forEach(o => {
        o.disabled = true;
        if (o.dataset.v === ex.answer) o.classList.add('right');
        else if (o.classList.contains('sel')) o.classList.add('wrong');
      }),
      onKey: e => { const k = +e.key; if (k >= 1 && k <= opts.length) choose(opts[k - 1]); }
    };
  },

  type(ex, box) {
    box.innerHTML = `
      <h2 class="q">${esc(ex.q)}</h2>
      <div class="prompt-card"><span class="fr-word">${esc(ex.show)}</span></div>
      <textarea class="answer-input" id="ans" rows="2" placeholder="Tape ta réponse…" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>`;
    const inp = $('#ans', box);
    inp.addEventListener('input', () => setReady(inp.value.trim().length > 0));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); } });
    setTimeout(() => inp.focus(), 50);
    return {
      value: () => inp.value.trim(),
      check: () => {
        const v = inp.value.trim();
        const exact = ex.answers.some(a => noArticle(norm(a)) === noArticle(norm(v)));
        const close = ex.answers.some(a => noArticle(loose(a)) === noArticle(loose(v)));
        if (exact) return { ok: true };
        if (close) return { ok: true, note: `Attention aux accents : <b>${esc(ex.answers[0])}</b>` };
        return { ok: false };
      },
      lock: () => { inp.disabled = true; speak(ex.answers[0]); }
    };
  },

  build(ex, box) {
    const tiles = shuffle([...ex.answer, ...ex.extra]).map((t, i) => ({ t, id: i }));
    const chosen = [];
    const isTarget = !ex.listen && ex.showLang === 'target';
    box.innerHTML = `
      <h2 class="q">${ex.listen ? 'Écris ce que tu entends' : 'Traduis cette phrase'}</h2>
      ${ex.listen
        ? `<div class="listen-row">${speakBtn(ex.show, true)}<button class="speak slow" data-speak="${esc(ex.show)}" data-slow="1" aria-label="Écouter lentement">${ICON_TURTLE}</button></div>`
        : `<div class="speech">
            <div class="mini-mascot">${MASCOT}</div>
            <div class="bubble-text">${isTarget ? speakBtn(ex.show) : ''}${isTarget
              ? ex.show.split(' ').map(w => `<span class="tword" data-speak="${esc(w.replace(/[¿¡.,!?]/g, ''))}">${esc(w)}</span>`).join(' ')
              : esc(ex.show)}</div>
          </div>`}
      <div class="answer-line" id="line"></div>
      <div class="bank" id="bank">
        ${tiles.map(t => `<span class="slot"><button class="tile" data-id="${t.id}">${esc(t.t)}</button></span>`).join('')}
      </div>`;
    bindSpeak(box);
    const line = $('#line', box);
    const bank = $('#bank', box);
    const targetTiles = !isTarget; // les tuiles sont dans la langue cible
    const draw = () => {
      line.innerHTML = chosen.map(id => `<button class="tile" data-id="${id}">${esc(tiles[id].t)}</button>`).join('');
      bank.querySelectorAll('.tile').forEach(b => b.classList.toggle('used', chosen.includes(+b.dataset.id)));
      line.querySelectorAll('.tile').forEach(b => b.addEventListener('click', () => {
        if (L.phase !== 'answer') return;
        chosen.splice(chosen.indexOf(+b.dataset.id), 1); sfx.tap(); draw();
      }));
      setReady(chosen.length > 0);
    };
    bank.querySelectorAll('.tile').forEach(b => b.addEventListener('click', () => {
      if (L.phase !== 'answer' || b.classList.contains('used')) return;
      chosen.push(+b.dataset.id);
      if (targetTiles) speak(tiles[+b.dataset.id].t); else sfx.tap();
      draw();
    }));
    if (ex.listen) setTimeout(() => speak(ex.show), 300);
    return {
      value: () => chosen.length ? chosen.map(i => tiles[i].t).join(' ') : null,
      check: () => {
        const v = chosen.map(i => tiles[i].t).join(' ');
        return { ok: loose(v) === loose(ex.answer.join(' ')) };
      },
      lock: () => box.querySelectorAll('.tile').forEach(b => b.disabled = true),
      onKey: e => {
        if (e.key === 'Backspace' && chosen.length) { chosen.pop(); draw(); }
      }
    };
  },

  match(ex, box) {
    const left = shuffle(ex.pairs.map(p => p[0]));
    const right = shuffle(ex.pairs.map(p => p[1]));
    const map = Object.fromEntries(ex.pairs.map(p => [p[0], p[1]]));
    let selL = null, selR = null, matched = 0;
    box.innerHTML = `
      <h2 class="q">Associe les paires</h2>
      <div class="match">
        <div class="mcol">${left.map((w, i) => `<button class="opt m" data-side="L" data-v="${esc(w)}"><kbd>${i + 1}</kbd><span>${esc(w)}</span></button>`).join('')}</div>
        <div class="mcol">${right.map((w, i) => `<button class="opt m" data-side="R" data-v="${esc(w)}"><kbd>${i + 1 + left.length}</kbd><span>${esc(w)}</span></button>`).join('')}</div>
      </div>`;
    const all = [...box.querySelectorAll('.opt')];
    const tryMatch = () => {
      if (!selL || !selR) return;
      const a = selL, b = selR;
      selL = selR = null;
      if (map[a.dataset.v] === b.dataset.v) {
        [a, b].forEach(x => { x.classList.remove('sel'); x.classList.add('right'); x.disabled = true; });
        matched++;
        sfx.ok();
        if (matched === ex.pairs.length) setTimeout(() => { if (L && L.ex === ex) grade(true); }, 350);
      } else {
        [a, b].forEach(x => { x.classList.remove('sel'); x.classList.add('wrong'); setTimeout(() => x.classList.remove('wrong'), 500); });
        sfx.bad();
        L.combo = 0;
        updateProgress();
      }
    };
    const choose = b => {
      if (b.disabled) return;
      if (b.dataset.side === 'L') { selL = b; speak(b.dataset.v); } else { selR = b; sfx.tap(); }
      all.forEach(x => x.classList.toggle('sel', x === selL || x === selR));
      tryMatch();
    };
    all.forEach(b => b.addEventListener('click', () => choose(b)));
    return {
      value: () => matched === ex.pairs.length,
      check: () => ({ ok: true }),
      onKey: e => { const k = +e.key; if (k >= 1 && k <= all.length) choose(all[k - 1]); }
    };
  }
};

/* ---------- Démarrage ---------- */
regenHearts();
renderHome();
setInterval(() => { const before = S.hearts; regenHearts(); if (S.hearts !== before && !L) { const h = $('.topbar .heart b'); if (h) h.textContent = S.hearts; } }, 30000);
