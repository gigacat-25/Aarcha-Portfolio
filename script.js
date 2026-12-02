/* ============================================================
   SCRIPT.JS — the retro desktop
   Windows · taskbar · start menu · Paint · monitor · sky · cat · stickers · start up
   ============================================================ */

const desktop = document.getElementById('desktop');
const tasksEl = document.getElementById('tasks');
const startBtn = document.getElementById('startBtn');
const startMenu = document.getElementById('startMenu');
const balloon = document.getElementById('balloon');
const logon = document.getElementById('logon');
const screenEl = document.getElementById('screen');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const phone = window.matchMedia('(max-width: 720px)');

const wins = [...document.querySelectorAll('.win')];
const projects = wins.filter((win) => win.hasAttribute('data-project'));
const tasks = new Map(); // window -> its taskbar button
let zTop = 10;
let cascade = 0;

const isWin = (hash) => hash.length > 1 && wins.find((win) => `#${win.id}` === hash);
const nameOf = (win) => win.dataset.title;

function make(tag, className, html) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (html) el.innerHTML = html;
  if (tag === 'button') el.type = 'button';
  return el;
}
const icon = (name, className = '') => `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

// ── 1. Window behaviour ──

const EASE = 'cubic-bezier(0.2, 0.85, 0.25, 1)';

// The transform that squeezes `box` into the place and size of `target`
const squeeze = (box, target) => `translate(${target.left - box.left}px, ${target.top - box.top}px) scale(${target.width / box.width}, ${target.height / box.height})`;

// Grow a window out of whatever opened it (an icon, a link, its taskbar button)
function flyIn(win, origin) {
  if (calm.matches) return;
  const box = win.getBoundingClientRect();
  const from = origin && origin.getBoundingClientRect();
  const start = from && from.width ? squeeze(box, from) : `translate(${box.width * 0.04}px, ${box.height * 0.1 + 10}px) scale(0.92)`;
  win.animate([{ transform: start, opacity: 0.1 }, { opacity: 1, offset: 0.5 }, { transform: 'none', opacity: 1 }], { duration: from ? 340 : 420, easing: EASE });
}

// An empty frame that shrinks away in place of a window that closes or minimises
function ghost(win, target) {
  if (calm.matches) return;
  const box = win.getBoundingClientRect();
  if (!box.width) return;
  const base = screenEl.getBoundingClientRect();
  const el = make('div', 'ghost');
  Object.assign(el.style, { left: `${box.left - base.left - screenEl.clientLeft}px`, top: `${box.top - base.top - screenEl.clientTop}px`, width: `${box.width}px`, height: `${box.height}px` });
  screenEl.append(el);
  const end = target ? squeeze(box, target.getBoundingClientRect()) : `translate(${box.width * 0.06}px, ${box.height * 0.06}px) scale(0.88)`;
  el.animate([{ transform: 'none', opacity: 0.9 }, { transform: end, opacity: 0 }], { duration: target ? 280 : 180, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)', fill: 'forwards' });
  setTimeout(() => el.remove(), 320);
}

// Keep a window inside the desktop so its title bar is always reachable
function place(win, x, y) {
  const maxX = Math.max(0, desktop.clientWidth - win.offsetWidth);
  const maxY = Math.max(0, desktop.clientHeight - win.offsetHeight);
  win.style.left = `${Math.min(Math.max(0, x), maxX)}px`;
  win.style.top = `${Math.min(Math.max(0, y), maxY)}px`;
}

function activate(active) {
  wins.forEach((win) => win.classList.toggle('is-active', win === active));
  tasks.forEach((task, win) => task.setAttribute('aria-pressed', String(win === active)));
  if (active) active.style.zIndex = ++zTop;
}

function activateTopmost() {
  const open = wins.filter((win) => win.classList.contains('is-open') && !win.classList.contains('is-min'));
  open.sort((a, b) => b.style.zIndex - a.style.zIndex);
  activate(open[0]);
}

function addTask(win) {
  const task = make('button', 'task', icon(win.dataset.icon));
  const label = make('span');
  label.textContent = nameOf(win);
  task.append(label);
  task.title = nameOf(win);
  task.setAttribute('aria-label', nameOf(win));
  task.addEventListener('click', () => {
    if (win.classList.contains('is-active')) minimise(win);
    else open(win, null, task);
  });
  tasks.set(win, task);
  tasksEl.append(task);
}

// `from` is the window this one replaces (previous / next project), `origin` the thing that was clicked
function open(win, from, origin) {
  const isNew = !tasks.has(win);
  const wasHidden = isNew || win.classList.contains('is-min');
  const at = from && { x: from.offsetLeft, y: from.offsetTop, max: from.classList.contains('is-max') };
  if (from && from !== win) close(from, false);
  win.classList.add('is-open');
  win.classList.remove('is-min');
  if (isNew) {
    addTask(win);
    win.classList.toggle('is-max', Boolean(at && at.max));
    win.style.width = `${win.dataset.w}px`;
    win.style.height = win.dataset.h ? `${win.dataset.h}px` : '';
    if (at) {
      place(win, at.x, at.y);
    } else {
      const shift = win.id === 'welcome' ? 0 : (cascade++ % 6) * 24;
      const x = (desktop.clientWidth - win.offsetWidth) / 2;
      const y = (desktop.clientHeight - win.offsetHeight) * 0.36;
      place(win, win.id === 'welcome' ? x : x - 40 + shift, win.id === 'welcome' ? y : Math.min(y, 60) + shift);
    }
  }
  activate(win);
  if (wasHidden && !from) flyIn(win, origin);
  win.focus({ preventScroll: true });
  if (win.id !== 'welcome') {
    balloon.hidden = true;
    history.replaceState(null, '', `#${win.id}`);
  }
}

function minimise(win) {
  ghost(win, tasks.get(win));
  win.classList.add('is-min');
  if (win.contains(document.activeElement)) tasks.get(win).focus();
  activateTopmost();
}

function close(win, moveFocus = true) {
  if (!tasks.has(win)) return;
  if (moveFocus) ghost(win);
  win.classList.remove('is-open', 'is-min', 'is-max');
  tasks.get(win).remove();
  tasks.delete(win);
  activateTopmost();
  if (location.hash === `#${win.id}`) history.replaceState(null, '', location.pathname + location.search);
  if (moveFocus) {
    const next = wins.find((item) => item.classList.contains('is-active'));
    (next || document.querySelector(`.icon[href="#${win.id}"]`) || startBtn).focus({ preventScroll: true });
  }
}

function toggleMax(win) {
  if (phone.matches) return;
  const before = win.getBoundingClientRect();
  win.classList.toggle('is-max');
  if (!calm.matches) win.animate([{ transform: squeeze(win.getBoundingClientRect(), before) }, { transform: 'none' }], { duration: 260, easing: EASE });
}

// ── 2. Window frame (title bar, menus, toolbar, address, status) ──

function buildMenu(win) {
  const go = ['projects', 'about', 'leadership', 'recognition', 'technical', 'contact'];
  const menus = {
    File: [['Close', () => close(win)]],
    ...(win.id === 'paint' && { Edit: [['Undo', () => paint.undo()], ['Redo', () => paint.redo()]] }),
    View: [['Maximize / Restore', () => toggleMax(win)], ['Minimize', () => minimise(win)]],
    Go: go.map((id) => [document.querySelector(`.icon[href="#${id}"] span`).textContent, () => open(document.getElementById(id))]),
  };
  if (win.id === 'paint') {
    menus.File.unshift(['New', () => paint.clear()], ['Save as PNG', () => paint.save()]);
  }
  const bar = make('div', 'menubar');
  Object.entries(menus).forEach(([name, items]) => {
    const menu = make('div', 'menu');
    const btn = make('button');
    const list = make('div', 'menu-list');
    btn.textContent = name;
    btn.setAttribute('aria-expanded', 'false');
    list.hidden = true;
    items.forEach(([label, action]) => {
      const item = make('button');
      item.textContent = label;
      item.addEventListener('click', () => { closeMenus(); action(); });
      list.append(item);
    });
    btn.addEventListener('click', () => {
      const show = list.hidden;
      closeMenus();
      list.hidden = !show;
      btn.setAttribute('aria-expanded', String(show));
    });
    menu.append(btn, list);
    bar.append(menu);
  });
  return bar;
}

function closeMenus() {
  let wasOpen = false;
  document.querySelectorAll('.menu-list:not([hidden])').forEach((list) => {
    list.hidden = true;
    list.previousElementSibling.setAttribute('aria-expanded', 'false');
    wasOpen = true;
  });
  return wasOpen;
}

function buildToolbar(win) {
  const bar = make('div', 'toolbar');
  const add = (className, symbol, label, title, action) => {
    const btn = make('button', className, `<i aria-hidden="true">${symbol}</i>${label}`);
    btn.title = title;
    btn.addEventListener('click', action);
    bar.append(btn);
  };
  if (win.hasAttribute('data-project')) {
    const at = projects.indexOf(win);
    const prev = projects[(at - 1 + projects.length) % projects.length];
    const next = projects[(at + 1) % projects.length];
    add('', '←', 'Previous', `Previous project: ${nameOf(prev)}`, () => open(prev, win));
    add('', '→', 'Next', `Next project: ${nameOf(next)}`, () => open(next, win));
  }
  add('up', '↑', 'All projects', 'Open My Projects', () => open(document.getElementById(win.dataset.up), win));
  return bar;
}

function otherProjects(win) {
  const box = make('div', 'box', '<h3>Other Projects</h3>');
  const list = make('ul');
  projects.filter((item) => item !== win).forEach((item) => {
    const row = make('li');
    const link = make('a', '', icon(item.dataset.icon));
    link.href = `#${item.id}`;
    link.append(nameOf(item));
    row.append(link);
    list.append(row);
  });
  box.append(list);
  return box;
}

const GLYPHS = {
  Minimize: ['min', 'M1 10h6'],
  Maximize: ['max', 'M1.500 2h9v8.500h-9zM1.500 3h9'],
  Close: ['close', 'M2 2l8 8M10 2l-8 8'],
};

function frame(win) {
  const title = nameOf(win);
  win.tabIndex = -1;
  win.setAttribute('role', 'dialog');
  win.setAttribute('aria-label', title);

  const bar = make('div', 'bar', icon(win.dataset.icon, 'ti'));
  const text = make('span', 'tt');
  text.textContent = title;
  bar.append(text);
  bar.tabIndex = 0;
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', `${title} window. Arrow keys move it, Escape closes it.`);
  const actions = { Minimize: () => minimise(win), Maximize: () => toggleMax(win), Close: () => close(win) };
  Object.entries(GLYPHS).forEach(([name, [key, path]]) => {
    const btn = make('button', `wb wb-${key}`, `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${path}"/></svg>`);
    btn.setAttribute('aria-label', `${name} ${title}`);
    btn.addEventListener('click', actions[name]);
    bar.append(btn);
  });

  const parts = [bar];
  if (win.dataset.kind !== 'dialog') parts.push(buildMenu(win));
  if (win.dataset.up) parts.push(buildToolbar(win));
  if (win.dataset.path) {
    const address = make('div', 'address', `<span>Address</span><div>${icon(win.dataset.icon)}<span></span></div>`);
    address.querySelector(':scope > div > span').textContent = win.dataset.path;
    parts.push(address);
  }
  win.prepend(...parts);

  if (win.hasAttribute('data-project')) {
    win.querySelector('.side').append(otherProjects(win));
    const status = make('div', 'status');
    status.textContent = `Project ${projects.indexOf(win) + 1} of ${projects.length}`;
    win.append(status);
  } else if (win.dataset.path) {
    const count = win.querySelectorAll('.tile, .group, tbody tr').length;
    const status = make('div', 'status');
    status.textContent = `${count} objects`;
    win.append(status);
  }

  const raise = () => {
    if (win.classList.contains('is-open') && !win.classList.contains('is-active')) activate(win);
  };
  win.addEventListener('pointerdown', raise);
  win.addEventListener('focusin', raise);

  bar.addEventListener('dblclick', (e) => { if (!e.target.closest('.wb')) toggleMax(win); });
  bar.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
    if (!step || e.target !== bar || phone.matches || win.classList.contains('is-max')) return;
    e.preventDefault();
    place(win, win.offsetLeft + step[0], win.offsetTop + step[1]);
  });
  bar.addEventListener('pointerdown', (e) => {
    if (phone.matches || e.button !== 0 || e.target.closest('.wb') || win.classList.contains('is-max')) return;
    const dx = e.clientX - win.offsetLeft;
    const dy = e.clientY - win.offsetTop;
    const move = (ev) => place(win, ev.clientX - dx, ev.clientY - dy);
    const stop = () => {
      bar.removeEventListener('pointermove', move);
      bar.removeEventListener('pointerup', stop);
      bar.removeEventListener('pointercancel', stop);
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', stop);
    bar.addEventListener('pointercancel', stop);
    bar.setPointerCapture(e.pointerId);
  });

  win.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => close(win)));
}

wins.forEach(frame);

// ── 3. Links to windows ──

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]');
  const win = link && isWin(link.getAttribute('href'));
  if (!win || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  setStart(false);
  open(win, null, link.querySelector('svg') || link);
});
window.addEventListener('hashchange', () => {
  const win = isWin(location.hash);
  if (win) open(win);
});

// ── 4. Start menu, log off ──

function setStart(show) {
  startMenu.hidden = !show;
  startBtn.setAttribute('aria-expanded', String(show));
  if (show) startMenu.querySelector('a').focus({ preventScroll: true });
}
startBtn.addEventListener('click', () => setStart(startMenu.hidden));
startMenu.addEventListener('keydown', (e) => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const items = [...startMenu.querySelectorAll('a, button')];
  items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
});

function closeAll() {
  [...tasks.keys()].forEach((win) => close(win, false));
  setStart(false);
}
document.getElementById('closeAll').addEventListener('click', () => { closeAll(); startBtn.focus(); });
document.getElementById('logOff').addEventListener('click', () => {
  closeAll();
  logon.hidden = false;
  document.getElementById('logOn').focus();
});
document.getElementById('logOn').addEventListener('click', () => {
  logon.hidden = true;
  open(document.getElementById('welcome'));
});

document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.menu')) closeMenus();
  if (!startMenu.hidden && !e.target.closest('#startMenu, #startBtn')) setStart(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !logon.hidden) return;
  if (!startMenu.hidden) { setStart(false); startBtn.focus(); return; }
  if (closeMenus()) return;
  const win = e.target.closest('.win');
  if (win) close(win);
});

// ── 5. Tabs (System Properties) ──

document.querySelectorAll('[role="tablist"]').forEach((list) => {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const select = (tab) => tabs.forEach((item) => {
    const on = item === tab;
    item.setAttribute('aria-selected', String(on));
    item.tabIndex = on ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });
  select(tabs[0]);
});

// ── 6. Contact: pass the message to Gmail or the visitor's email app ──
// The links are kept up to date as the visitor types, so they are ordinary
// links when clicked and no pop-up blocker gets in the way.

const EMAIL = 'aarchaullasan@gmail.com';
const mailForm = document.getElementById('mailForm');
const sendGmail = document.getElementById('sendGmail');
const copyEmail = document.getElementById('copyEmail');

function updateMailLinks() {
  const subject = encodeURIComponent(document.getElementById('mailSubject').value);
  const body = encodeURIComponent(document.getElementById('mailBody').value.replaceAll('\n', '\r\n'));
  sendGmail.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}&su=${subject}&body=${body}`;
  document.getElementById('sendApp').href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
}
mailForm.addEventListener('input', updateMailLinks);
updateMailLinks();
mailForm.addEventListener('submit', (e) => { // Enter in the subject line
  e.preventDefault();
  sendGmail.click();
});

copyEmail.addEventListener('click', async () => {
  const label = copyEmail.textContent;
  try {
    await navigator.clipboard.writeText(EMAIL);
    copyEmail.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren(mailForm.querySelector('.mail-fields a')); // ready for Ctrl+C
    copyEmail.textContent = 'Press Ctrl+C';
  }
  copyEmail.disabled = true;
  setTimeout(() => { copyEmail.textContent = label; copyEmail.disabled = false; }, 1800);
});

// ── 7. Paint ──
// Everything is drawn in hard-edged pixels, like the original. Left button uses
// the first colour, right button the second. The drawing stays in the window
// until the page is reloaded.

const paint = (() => {
  const win = document.getElementById('paint');
  const area = win.querySelector('.paint-area');
  const canvas = document.getElementById('paintCanvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const swatches = { fg: document.getElementById('paintFg'), bg: document.getElementById('paintBg') };
  const undoBtn = document.getElementById('paintUndo');
  const COLOURS = [
    ['Black', '#000000'], ['Dark grey', '#808080'], ['Maroon', '#800000'], ['Olive', '#808000'], ['Dark green', '#008000'], ['Teal', '#008080'], ['Navy', '#000080'],
    ['Purple', '#800080'], ['Khaki', '#808040'], ['Forest', '#004040'], ['Sky blue', '#0080ff'], ['Steel blue', '#004080'], ['Violet', '#8000ff'], ['Brown', '#804000'],
    ['White', '#ffffff'], ['Light grey', '#c0c0c0'], ['Red', '#ff0000'], ['Yellow', '#ffff00'], ['Lime', '#00ff00'], ['Cyan', '#00ffff'], ['Blue', '#0000ff'],
    ['Magenta', '#ff00ff'], ['Cream', '#ffff80'], ['Mint', '#00ff80'], ['Pale blue', '#80ffff'], ['Periwinkle', '#8080ff'], ['Hot pink', '#ff0080'], ['Orange', '#ff8040'],
  ];
  const HISTORY = 12;
  const colour = { fg: '#000000', bg: '#ffffff' };
  let tool = 'pencil';
  let size = 4;
  let undoStack = [];
  let redoStack = [];

  const snapshot = () => ctx.getImageData(0, 0, canvas.width, canvas.height);

  function restore(image) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.putImageData(image, 0, 0);
  }

  function remember() {
    undoStack.push(snapshot());
    if (undoStack.length > HISTORY) undoStack.shift();
    redoStack = [];
    undoBtn.disabled = false;
  }
  function step(from, to) {
    if (!from.length) return;
    to.push(snapshot());
    restore(from.pop());
    undoBtn.disabled = !undoStack.length;
  }
  const undo = () => step(undoStack, redoStack);
  const redo = () => step(redoStack, undoStack);

  function clear() {
    remember();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function save() {
    canvas.toBlob((blob) => {
      const link = make('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'my-drawing.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    }, 'image/png');
  }

  // Grow the canvas to fill the window, keeping what is already drawn
  function fit() {
    const w = Math.max(canvas.width, area.clientWidth);
    const h = Math.max(canvas.height, area.clientHeight);
    if (!area.clientWidth || (w === canvas.width && h === canvas.height)) return;
    const old = canvas.dataset.ready ? snapshot() : null;
    canvas.width = w;
    canvas.height = h;
    canvas.dataset.ready = 'true';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    if (old) ctx.putImageData(old, 0, 0);
  }
  new ResizeObserver(fit).observe(area);

  // ── Drawing ──
  function dot(x, y, d, square) {
    if (square || d < 3) {
      ctx.fillRect(x - (d >> 1), y - (d >> 1), d, d);
      return;
    }
    const r = d / 2;
    for (let row = 0; row < d; row++) {
      const dy = row + 0.5 - r;
      const half = Math.round(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(x - half, y - (d >> 1) + row, half * 2, 1);
    }
  }
  function line(a, b, d, square) {
    const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
    for (let i = 0; i <= steps; i++) {
      dot(Math.round(a.x + ((b.x - a.x) * i) / steps), Math.round(a.y + ((b.y - a.y) * i) / steps), d, square);
    }
  }
  function rect(a, b, d) {
    line(a, { x: b.x, y: a.y }, d, true);
    line({ x: b.x, y: a.y }, b, d, true);
    line(b, { x: a.x, y: b.y }, d, true);
    line({ x: a.x, y: b.y }, a, d, true);
  }
  function ellipse(a, b, d) {
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    const rx = Math.abs(b.x - a.x) / 2;
    const ry = Math.abs(b.y - a.y) / 2;
    const steps = Math.max(16, Math.ceil((rx + ry) * 4));
    for (let i = 0; i < steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      dot(Math.round(cx + rx * Math.cos(t)), Math.round(cy + ry * Math.sin(t)), d);
    }
  }
  function fill(start) {
    const { width: w, height: h } = canvas;
    const image = snapshot();
    const px = new Uint32Array(image.data.buffer);
    const target = px[start.y * w + start.x];
    ctx.fillRect(start.x, start.y, 1, 1);
    const paintAs = new Uint32Array(ctx.getImageData(start.x, start.y, 1, 1).data.buffer)[0];
    if (target === paintAs) return;
    const stack = [start.y * w + start.x];
    while (stack.length) {
      let i = stack.pop();
      if (px[i] !== target) continue;
      const rowStart = i - (i % w);
      const rowEnd = rowStart + w;
      while (i > rowStart && px[i - 1] === target) i--;
      let above = false;
      let below = false;
      for (; i < rowEnd && px[i] === target; i++) {
        px[i] = paintAs;
        const up = i >= w && px[i - w] === target;
        const down = i + w < w * h && px[i + w] === target;
        if (up && !above) stack.push(i - w);
        if (down && !below) stack.push(i + w);
        above = up;
        below = down;
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  const SHAPES = { line, rect, ellipse };
  const pointAt = (e) => {
    const box = canvas.getBoundingClientRect();
    return { x: Math.floor(e.clientX - box.left), y: Math.floor(e.clientY - box.top) };
  };
  const inside = (p) => p.x >= 0 && p.y >= 0 && p.x < canvas.width && p.y < canvas.height;

  let active = null; // the pointer that is drawing
  canvas.addEventListener('pointerdown', (e) => {
    if (active !== null || (e.button !== 0 && e.button !== 2)) return;
    const start = pointAt(e);
    const which = e.button === 2 ? 'bg' : 'fg';
    if (!inside(start)) return;

    if (tool === 'pick') {
      const [r, g, b] = ctx.getImageData(start.x, start.y, 1, 1).data;
      setColour(which, `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`);
      return;
    }

    remember();
    ctx.fillStyle = tool === 'eraser' ? colour.bg : colour[which];
    if (tool === 'fill') { fill(start); return; }

    const before = undoStack[undoStack.length - 1];
    const shape = SHAPES[tool];
    const width = { pencil: size / 2, eraser: size * 3 }[tool] || size;
    let last = start;
    const draw = (p) => {
      if (shape) {
        ctx.putImageData(before, 0, 0);
        shape(start, p, width);
      } else {
        line(last, p, width, tool !== 'brush');
        last = p;
      }
    };
    draw(start);

    active = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    const move = (ev) => {
      if (ev.pointerId !== active) return;
      const points = shape || !ev.getCoalescedEvents ? [ev] : ev.getCoalescedEvents();
      (points.length ? points : [ev]).forEach((item) => draw(pointAt(item)));
    };
    const stop = (ev) => {
      if (ev.pointerId !== active) return;
      active = null;
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', stop);
      canvas.removeEventListener('pointercancel', stop);
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
  });

  // ── Tools, sizes and colours ──
  function setColour(which, value) {
    colour[which] = value;
    swatches[which].style.background = value;
  }
  const choose = (selector, chosen) => win.querySelectorAll(selector).forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn === chosen));
  });
  win.querySelectorAll('[data-tool]').forEach((btn) => btn.addEventListener('click', () => {
    tool = btn.dataset.tool;
    canvas.dataset.tool = tool;
    choose('[data-tool]', btn);
  }));
  win.querySelectorAll('[data-size]').forEach((btn) => btn.addEventListener('click', () => {
    size = Number(btn.dataset.size);
    choose('[data-size]', btn);
  }));
  const palette = win.querySelector('.paint-colours');
  COLOURS.forEach(([name, value]) => {
    const btn = make('button');
    btn.style.background = value;
    btn.title = name;
    btn.setAttribute('aria-label', name);
    btn.addEventListener('click', () => setColour('fg', value));
    btn.addEventListener('contextmenu', () => setColour('bg', value));
    palette.append(btn);
  });
  win.querySelector('.paint').addEventListener('contextmenu', (e) => e.preventDefault());

  undoBtn.addEventListener('click', undo);
  document.getElementById('paintClear').addEventListener('click', clear);
  document.getElementById('paintSave').addEventListener('click', save);
  win.addEventListener('keydown', (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    const key = e.key.toLowerCase();
    const action = { z: e.shiftKey ? redo : undo, y: redo, s: save }[key];
    if (!action) return;
    e.preventDefault();
    action();
  });

  return { undo, redo, clear, save };
})();

// ── 8. Selecting icons by dragging a box on the desktop ──

const marquee = document.getElementById('marquee');
const icons = [...document.querySelectorAll('.icon')];
icons.forEach((item) => { item.draggable = false; });

desktop.addEventListener('pointerdown', (e) => {
  const picked = e.target.closest('.icon');
  if (!e.target.closest('.win, .balloon')) icons.forEach((item) => item.classList.toggle('is-selected', item === picked));
  const onEmpty = e.target === desktop || e.target.classList.contains('icons');
  if (!onEmpty || e.pointerType !== 'mouse' || e.button !== 0) return;
  activate(null);

  const base = desktop.getBoundingClientRect();
  const x0 = e.clientX;
  const y0 = e.clientY;
  const move = (ev) => {
    const x = Math.min(Math.max(ev.clientX, base.left), base.right);
    const y = Math.min(Math.max(ev.clientY, base.top), base.bottom);
    const box = { left: Math.min(x0, x), top: Math.min(y0, y), right: Math.max(x0, x), bottom: Math.max(y0, y) };
    marquee.hidden = false;
    marquee.style.left = `${box.left - base.left}px`;
    marquee.style.top = `${box.top - base.top}px`;
    marquee.style.width = `${box.right - box.left}px`;
    marquee.style.height = `${box.bottom - box.top}px`;
    icons.forEach((item) => {
      const r = item.getBoundingClientRect();
      const hit = r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top;
      item.classList.toggle('is-selected', hit);
    });
  };
  const stop = () => {
    marquee.hidden = true;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', stop);
    window.removeEventListener('pointercancel', stop);
  };
  e.preventDefault();
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
});

// ── 9. Clock (Bengaluru time) and tip ──

const clock = document.getElementById('clock');
const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const tick = () => { clock.textContent = time.format(new Date()); };
tick();
setInterval(tick, 15000);

balloon.querySelector('button').addEventListener('click', () => { balloon.hidden = true; });

// Keep windows on the desktop when the page or the monitor changes size
new ResizeObserver(() => {
  if (phone.matches) return;
  tasks.forEach((task, win) => {
    if (!win.classList.contains('is-min') && !win.classList.contains('is-max')) place(win, win.offsetLeft, win.offsetTop);
  });
}).observe(desktop);

// ── 10. The monitor: enlarge, shrink, power ──

const enlargeBtn = document.getElementById('enlarge');
const shrinkBtn = document.getElementById('shrink');
const power = document.getElementById('power');
let powered = true;

function setLarge(large) {
  const apply = () => document.body.classList.toggle('is-large', large);
  if (document.startViewTransition && !calm.matches) document.startViewTransition(apply);
  else apply();
}

// The tube lighting up or collapsing to a line
function crt(on) {
  if (calm.matches) return;
  const tube = make('div', `crt crt-${on ? 'on' : 'off'}`, '<i></i><i></i><b></b>');
  screenEl.append(tube);
  setTimeout(() => tube.remove(), on ? 620 : 520);
}
function setPower(on) {
  if (on === powered) return;
  powered = on;
  screenEl.inert = !on;
  power.setAttribute('aria-pressed', String(on));
  crt(on);
  setTimeout(() => document.body.classList.toggle('is-off', !powered), on || calm.matches ? 0 : 470);
}
enlargeBtn.addEventListener('click', () => { setPower(true); setLarge(true); });
shrinkBtn.addEventListener('click', () => setLarge(false));
power.addEventListener('click', () => setPower(!powered));

// ── 11. Sky and room lights ──

const SKIES = { day: 'Day', dusk: 'Sunset', night: 'Night' };
const skyKnob = document.getElementById('skyKnob');
const lightKnob = document.getElementById('lightKnob');
const skyBtn = document.getElementById('skyBtn');
let skyTurns = 0;

function setLights(on) {
  document.body.classList.toggle('is-dark', !on);
  lightKnob.style.setProperty('--turn', on ? '0deg' : '-120deg');
  lightKnob.setAttribute('aria-pressed', String(on));
}
function nextSky() {
  const names = Object.keys(SKIES);
  const now = names[(names.indexOf(document.body.dataset.sky) + 1) % names.length];
  document.body.dataset.sky = now;
  skyKnob.style.setProperty('--turn', `${++skyTurns * 120}deg`);
  [skyKnob, skyBtn].forEach((btn) => btn.setAttribute('aria-label', `Change the sky. Now: ${SKIES[now]}`));
  if (now !== 'dusk') setLights(now === 'day');
}
skyKnob.addEventListener('click', nextSky);
skyBtn.addEventListener('click', nextSky);
lightKnob.addEventListener('click', () => setLights(document.body.classList.contains('is-dark')));

// ── 12. Desktop cat: swats the mouse, gives tips ──

const buddy = document.getElementById('buddy');
const tip = document.getElementById('tip');
const TIPS = [
  'Short on time? Open Rotasphere first. 50+ clubs use it.',
  'Press the little sun by the clock. Keep pressing.',
  'Open Paint and draw me something. You can download it.',
  'Aarcha keeps fish. I only get the stickers. Drag one anywhere.',
  'Bring your mouse a little closer. I dare you.',
  'Want to talk to Aarcha? Open Contact Me.',
  'Click any folder to open it. Drag windows by the blue bar.',
];
const hasMouse = window.matchMedia('(hover: hover)');
let tipAt = 0;
buddy.addEventListener('click', () => {
  const framed = !phone.matches && !document.body.classList.contains('is-large');
  const fits = (text) => (framed || !text.includes('stickers')) && (hasMouse.matches || !text.includes('mouse'));
  while (!fits(TIPS[tipAt % TIPS.length])) tipAt += 1;
  tip.textContent = TIPS[tipAt++ % TIPS.length];
  balloon.hidden = false;
  buddy.classList.remove('is-hopping');
  void buddy.offsetWidth; // restart the hop
  buddy.classList.add('is-hopping');
});

// Front legs, in the drawing's own units (110 wide). Each runs from a shoulder to a paw.
const REACH = 86;
const arms = [...buddy.querySelectorAll('.cat-arm')].map((el, i) => ({
  el,
  side: i ? 1 : -1,
  shoulder: { x: i ? 68 : 42, y: 76 },
  rest: { x: i ? 65 : 45, y: 103 },
}));
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

function poseArm({ el, side, shoulder, rest }, paw) {
  const lift = Math.min(1, Math.hypot(paw.x - rest.x, paw.y - rest.y) / 40);
  const elbow = mix(shoulder, paw, 0.5);
  const line = `M${shoulder.x} ${shoulder.y}Q${elbow.x + side * 5 * lift} ${elbow.y + 9 * lift} ${paw.x} ${paw.y}`;
  el.querySelectorAll('path[class]').forEach((path) => path.setAttribute('d', line));
  const turn = Math.atan2(paw.y - shoulder.y, paw.x - shoulder.x) * (180 / Math.PI) - 90;
  el.querySelector('.cat-paw').setAttribute('transform', `translate(${paw.x} ${paw.y}) rotate(${turn * lift})`);
}
arms.forEach((arm) => poseArm(arm, arm.rest));

// Where a point on the page sits in the drawing, which leg is closer, and how far it has to go
function aimAt(point) {
  const box = buddy.getBoundingClientRect();
  const unit = box.width / 110;
  const spot = { x: (point.x - box.left) / unit, y: (point.y - box.top) / unit };
  const arm = arms[spot.x < 55 ? 0 : 1];
  return { spot, arm, far: Math.hypot(spot.x - arm.shoulder.x, spot.y - arm.shoulder.y) };
}

// Paw up, slap down on the target, back to the floor. `target` is read every frame, so it can be chased.
let swatting = false;
function swat(target, onHit, onDone) {
  swatting = true;
  const { arm } = aimAt(target());
  const began = performance.now();
  let hit;
  let landed = false;
  arm.el.parentNode.append(arm.el); // the moving leg goes in front
  const frame = (now) => {
    const t = Math.max(0, now - began);
    if (!landed) {
      const { spot } = aimAt(target());
      const far = Math.hypot(spot.x - arm.shoulder.x, spot.y - arm.shoulder.y) || 1;
      hit = mix(arm.shoulder, spot, Math.min(1, REACH / far));
      buddy.style.setProperty('--lean', `${Math.max(-9, Math.min(9, (spot.x - 55) / 7))}deg`);
    }
    const raised = { x: hit.x - arm.side * 8, y: hit.y - 26 };
    const through = { x: hit.x + arm.side * 7, y: hit.y + 9 };
    if (t >= 200 && !landed) {
      landed = true;
      onHit?.(arm.side);
    }
    if (t < 130) poseArm(arm, mix(arm.rest, raised, 1 - (1 - t / 130) ** 2));
    else if (t < 200) poseArm(arm, mix(raised, hit, ((t - 130) / 70) ** 2));
    else if (t < 270) poseArm(arm, mix(hit, through, (t - 200) / 70));
    else if (t < 470) poseArm(arm, mix(through, arm.rest, 1 - (1 - (t - 270) / 200) ** 2));
    else {
      poseArm(arm, arm.rest);
      swatting = false;
      onDone?.();
      return;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// The real pointer can't be moved, so it hides while a copy flies off and springs back
const fake = new Image();
fake.className = 'batted';
fake.alt = '';
fake.src = 'assets/cursor-arrow.png';
let mouse = null; // where the mouse is, what it is over, and whether the cat can get it
function placeFake() {
  fake.style.left = `${mouse.x}px`;
  fake.style.top = `${mouse.y}px`;
}
function knock(side) {
  if (!mouse.near) return;
  placeFake();
  document.body.append(fake);
  document.documentElement.classList.add('is-batted');
  fake.animate([
    { transform: 'none', easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)' },
    { transform: `translate(${side * 46}px, 20px) rotate(${side * 75}deg)`, offset: 0.35, easing: 'ease-in-out' },
    { transform: `translate(${side * -7}px, -3px) rotate(${side * -12}deg)`, offset: 0.8, easing: 'ease-out' },
    { transform: 'none' },
  ], { duration: 480 }).onfinish = () => {
    fake.remove();
    document.documentElement.classList.remove('is-batted');
  };
}

// Only the open desktop is fair game, so folders, windows and the taskbar stay easy to click
const isFair = (el) => Boolean(el.closest?.('.desktop')) && !el.closest('.win, .icon, .balloon');
let hits = 0; // since the mouse last moved: the cat gets bored after three
let readyAt = 0;
let again = 0;
function hunt() {
  clearTimeout(again);
  buddy.classList.toggle('is-hunting', mouse.near);
  if (swatting || !mouse.near || hits >= 3) return;
  const wait = readyAt - performance.now();
  if (wait > 0) {
    again = setTimeout(hunt, wait);
    return;
  }
  hits += 1;
  swat(() => mouse, knock, () => {
    readyAt = performance.now() + 260;
    hunt();
  });
}
document.documentElement.addEventListener('pointerleave', () => {
  if (!mouse) return;
  mouse.near = false;
  hunt();
});
// No mouse on a phone: it slaps the spot you tap
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || calm.matches || swatting || !isFair(e.target)) return;
  const tap = { x: e.clientX, y: e.clientY };
  if (aimAt(tap).far < REACH + 8) swat(() => tap);
});

// The wall and hill shift a little with the mouse, for depth
const wall = document.querySelector('.wall');
const hill = document.querySelector('.hill');
let queued = false;
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || calm.matches) return;
  mouse = { x: e.clientX, y: e.clientY, over: e.target, near: Boolean(mouse?.near) };
  hits = 0;
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    mouse.near = isFair(mouse.over) && aimAt(mouse).far < REACH + 8;
    placeFake();
    const sx = mouse.x / innerWidth - 0.5;
    const sy = mouse.y / innerHeight - 0.5;
    wall.style.transform = `translate(${sx * -20}px, ${sy * -14}px)`;
    hill.style.transform = `translateX(${sx * 12}px)`;
    hunt();
  });
});

// ── 13. String lights and stickers ──

const fairy = document.querySelector('.fairy');
const DROPS = 4; // swags across the page
const BULBS = 5; // per swag
const sag = (t) => 6 + 100 * t * (1 - t) * 0.5; // how far down the wire hangs, in px
let wire = '';
for (let s = 0; s < DROPS; s++) {
  const x0 = (s / DROPS) * 1000;
  const x1 = ((s + 1) / DROPS) * 1000;
  wire += `M${x0} 6Q${(x0 + x1) / 2} 56 ${x1} 6`;
  for (let b = 0; b < BULBS; b++) {
    const t = (b + 0.5) / BULBS;
    const bulb = make('i');
    bulb.style.left = `${((s + t) / DROPS) * 100}%`;
    bulb.style.top = `${sag(t) + 3}px`;
    fairy.append(bulb);
  }
}
fairy.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 1000 70" preserveAspectRatio="none"><path d="${wire}" fill="none" stroke="#33402d" stroke-width="1.500" vector-effect="non-scaling-stroke"/></svg>`);

document.querySelectorAll('.sticker').forEach((sticker) => {
  let x = 0;
  let y = 0;
  sticker.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    const home = sticker.getBoundingClientRect();
    const [minX, maxX] = [x - home.left, x + innerWidth - home.right];
    const [minY, maxY] = [y - home.top, y + innerHeight - home.bottom];
    const move = (ev) => {
      x = Math.min(Math.max(ev.clientX - dx, minX), maxX);
      y = Math.min(Math.max(ev.clientY - dy, minY), maxY);
      sticker.style.translate = `${x}px ${y}px`;
    };
    const stop = () => {
      sticker.classList.remove('is-held');
      sticker.removeEventListener('pointermove', move);
      sticker.removeEventListener('pointerup', stop);
      sticker.removeEventListener('pointercancel', stop);
    };
    sticker.classList.add('is-held');
    sticker.setPointerCapture(e.pointerId);
    sticker.addEventListener('pointermove', move);
    sticker.addEventListener('pointerup', stop);
    sticker.addEventListener('pointercancel', stop);
  });
});

// ── 14. Start up ──

// Older links to the previous version of this site still work
const OLD_LINKS = { '#technical-depth': '#technical', '#p-stackswipe': '#stackswipe', '#p-rotaract': '#rotasphere', '#event-booking': '#rotasphere', '#p-scene': '#the-scene-co', '#p-impactone': '#impactone' };
const wanted = isWin(OLD_LINKS[location.hash] || location.hash);
const welcome = document.getElementById('welcome');

// Icons pop in one by one, then the cat and its first tip
function arrive() {
  open(welcome);
  if (wanted) open(wanted);
  icons.forEach((item, i) => item.style.setProperty('--i', i));
  desktop.classList.add('arriving');
  setTimeout(() => desktop.classList.remove('arriving'), 2400);
  if (!wanted) {
    // The first tip waits for a click if it would cover the welcome window
    balloon.hidden = false;
    balloon.hidden = balloon.offsetLeft < welcome.offsetLeft + welcome.offsetWidth && balloon.offsetTop < welcome.offsetTop + welcome.offsetHeight;
  }
  // Hello: two swats at the air
  const air = () => {
    const box = buddy.getBoundingClientRect();
    return { x: box.left + 2, y: box.top + 30 };
  };
  if (!calm.matches) setTimeout(() => { if (!swatting) swat(air, null, () => swat(air)); }, 1900);
}

// The boot screen shows once per visit, never on a link to one project, and any click or key skips it
function boot() {
  welcome.classList.remove('is-open'); // it opens once the desktop is there
  const splash = make('div', 'boot', `${icon('smile')}<strong>Aarcha</strong><div><i></i></div>`);
  screenEl.append(splash);
  crt(true);
  const done = () => {
    clearTimeout(timer);
    window.removeEventListener('pointerdown', done, true);
    window.removeEventListener('keydown', done, true);
    splash.classList.add('is-done');
    setTimeout(() => splash.remove(), 450);
    arrive();
  };
  const timer = setTimeout(done, 1900);
  window.addEventListener('pointerdown', done, true);
  window.addEventListener('keydown', done, true);
}

let seen = false;
try {
  seen = sessionStorage.getItem('booted') === 'yes';
  sessionStorage.setItem('booted', 'yes');
} catch { /* private window: just show it */ }
if (seen || wanted || calm.matches) arrive();
else boot();
