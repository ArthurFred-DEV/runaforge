import { tree, schools, goals, maxCost } from './tree.js';
import { ancestors, totals, optimize, score } from './planner.js';
import { initial, toggle, encode, decode } from './state.js';
import { icon } from './icons.js';
import { drawAtlas } from './atlas.js';
import { paintNight } from './landscape.js';

const $ = id => document.getElementById(id);
const atlas = $('atlas');
const past = [], future = [];
const fromURL = () => decode(location.hash.slice(1));
let state = fromURL() ?? initial();
let reference = null, timeout;

function notify(message) {
  clearTimeout(timeout);
  $('toast').textContent = message;
  timeout = setTimeout(() => { $('toast').textContent = ''; }, 3300);
}

function render() {
  const { selected, pins, budget, goal } = state;
  const { spent, stats } = totals(tree, selected);
  const titles = ['Mago astral', 'Lâmina solar', 'Sentinela'];
  const major = stats.indexOf(Math.max(...stats));
  const balanced = Math.max(...stats) - Math.min(...stats) < 12;
  $('title').textContent = !selected.size ? 'Aprendiz' :
    balanced ? 'Tecelão estelar' : titles[major];
  $('crest').style.setProperty('--tone', balanced ? 'var(--gold)' : schools[major].color);
  $('crest').innerHTML = icon(!selected.size ? 'leaf' : balanced ? 'gem' : schools[major].symbol, 30);
  $('budget').value = budget;
  $('spent').textContent = spent;
  $('less').disabled = budget <= Math.max(1, spent);
  $('more').disabled = budget === maxCost;
  $('goal').value = goal;
  $('count').textContent = selected.size + (selected.size === 1 ? ' runa' : ' runas');
  document.querySelector('.meter div').style.width = 100 * spent / budget + '%';
  document.querySelector('.meter').style.setProperty('--steps', budget);
  $('metrics').innerHTML = schools.map(({ stat, color, symbol }, i) => {
    const diff = reference ? stats[i] - reference[i] : 0;
    const change = reference ? `<small class="${diff > 0 ? 'gain' : diff < 0 ? 'loss' : ''}">${diff > 0 ? '+' : ''}${diff}</small>` : '';
    const share = 100 * stats[i] / Math.max(1, ...stats, ...(reference ?? []));
    return `<div class="stat" style="--tone:${color}"><i>${icon(symbol,23)}</i>
      <div class="attribute">${stat}<div class="track"><div style="width:${share}%"></div></div></div>
      <b>${stats[i]}</b>${change}</div>`;
  }).join('');
  $('compare').querySelector('span').textContent = reference ? 'Encerrar comparação' : 'Salvar para comparar';
  $('pins').textContent = pins.size ? (pins.size === 1 ? '1 runa fixada' : pins.size + ' runas fixadas') :
    'Fixe runas para mantê-las na otimização.';
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  $('clear').disabled = !selected.size;
  atlas.querySelectorAll('[data-rune]').forEach(el => {
    const id = Number(el.dataset.rune);
    el.classList.toggle('active', selected.has(id));
    el.classList.toggle('fixed', pins.has(id));
    el.setAttribute('aria-label', tree[id].name + (selected.has(id) ? ', ativa' : ', inativa') +
      (pins.has(id) ? ', fixada' : ''));
  });
  atlas.querySelectorAll('[data-edge]').forEach(el => el.classList.toggle('active', selected.has(+el.dataset.edge)));
}

function update(next) {
  if (encode(next) === encode(state)) return;
  if (past.length >= 100) past.shift();
  past.push(state);
  future.length = 0;
  state = next;
  refresh();
}

function refresh() {
  history.replaceState(null, '', '#' + encode(state));
  render();
}

function move(from, to) {
  if (!from.length) return;
  to.push(state);
  state = from.pop();
  refresh();
}

function changeBudget(value) {
  const min = Math.max(1, totals(tree, state.selected).spent);
  if (!Number.isInteger(value) || value < min || value > maxCost) {
    $('budget').value = state.budget;
    return notify(`Com esta seleção, use um limite entre ${min} e ${maxCost}.`);
  }
  update({ ...state, budget: value });
}

function openRune(id) {
  $('tooltip').hidden = true;
  const active = state.selected.has(id), fixed = state.pins.has(id);
  const next = toggle(state, id);
  const node = tree[id];
  const current = totals(tree, state.selected);
  const planned = next?.selected ?? ancestors(tree, [...state.selected, id]);
  const spent = totals(tree, planned).spent;
  const cost = Math.abs(spent - current.spent);
  const count = Math.abs(planned.size - state.selected.size);
  const branch = count === 1 ? 'esta runa' : `as ${count} runas deste caminho`;
  const effect = `${active ? 'Remover' : 'Ativar'} ${branch} ${active ? 'libera' : 'custa'} ${points(cost)}.`;
  const description = next
    ? `${effect} Você usará ${spent} de ${state.budget} pontos.`
    : `${effect} Você precisa de mais ${points(spent - state.budget)}. Remova uma runa ou aumente o limite.`;
  const action = active ? 'Remover' : 'Ativar';
  const dialog = $('info');
  dialog.style.setProperty('--tone', schools[node.school].color);
  dialog.innerHTML = `<form method="dialog"><button aria-label="Fechar">${icon('close')}</button></form>
    <div class="rune-school">${icon(node.icon, 27)} ${schools[node.school].label} · ${points(node.cost)}</div>
    <h2 id="rune-title">${node.name}</h2>
    <p><b>${bonuses(node)}</b></p>
    <p>${description}</p>
    <div class="actions">
    <button id="toggle" class="primary" ${next ? '' : 'disabled'}>${action}</button>
    <button class="outline" id="lock" ${!active && !next ? 'disabled' : ''}>${icon('pin')}${fixed ? 'Desafixar' : active ? 'Fixar' : 'Ativar e fixar'}</button>
    </div>`;
  $('toggle').onclick = () => { dialog.close(); update(next); };
  $('lock').onclick = () => {
    const pins = new Set(state.pins);
    if (fixed) pins.delete(id);
    else pins.add(id);
    dialog.close();
    update({ ...(active ? state : next), pins });
  };
  dialog.showModal();
}

function points(count) {
  return `${count} ${count === 1 ? 'ponto' : 'pontos'}`;
}

function bonuses(node) {
  return node.bonus.map((n,i) => n ? '+' + n + ' ' + schools[i].stat : '').filter(Boolean).join(' · ');
}

function previewPath(rune) {
  const previous = atlas.querySelectorAll('.preview');
  previous.forEach(segment => segment.classList.remove('preview'));
  if (!rune) return;
  for (const id of ancestors(tree, [+rune.dataset.rune])) {
    atlas.querySelector(`[data-edge="${id}"]`).classList.add('preview');
  }
}

function initMap() {
  drawAtlas(atlas);
  paintNight(document.querySelector('canvas'));
  const tooltip = $('tooltip');
  let zoom = 1, x = 0, y = 0, drag = null, moved = false;
  function setView(level) {
    zoom = Math.min(3, Math.max(1, level));
    const radius = 352 / zoom, limit = 352 - radius;
    x = Math.min(limit, Math.max(-limit, x));
    y = Math.min(limit, Math.max(-limit, y));
    atlas.setAttribute('viewBox', [x-radius, y-radius, radius*2, radius*2].join(' '));
    atlas.classList.toggle('zoomed', zoom > 1);
    $('minus').disabled = zoom === 1;
    $('plus').disabled = zoom === 3;
  }
  $('plus').onclick = () => setView(zoom + .5);
  $('minus').onclick = () => setView(zoom - .5);
  $('fit').onclick = () => setView(1);
  setView(1);
  atlas.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch' || drag) return;
    const current = e.target.closest('[data-rune]');
    if (current !== e.relatedTarget?.closest?.('[data-rune]')) previewPath(current);
  });
  atlas.addEventListener('focusin', e => previewPath(e.target.closest('[data-rune]')));
  atlas.addEventListener('focusout', () => previewPath(null));
  atlas.addEventListener('pointerdown', event => {
    moved = false;
    if (zoom === 1 || !event.isPrimary) return;
    drag = { x, y, left: event.clientX, top: event.clientY };
  });
  atlas.addEventListener('pointermove', event => {
    const rune = event.target.closest('[data-rune]');
    tooltip.hidden = true;
    if (drag) {
      const dx = event.clientX - drag.left, dy = event.clientY - drag.top;
      if (!moved && Math.hypot(dx,dy) < 5) return;
      moved = true;
      atlas.setPointerCapture(event.pointerId);
      atlas.classList.add('dragging');
      const scale = atlas.getScreenCTM().a;
      x = drag.x - dx / scale;
      y = drag.y - dy / scale;
      return setView(zoom);
    }
    if (!rune || event.pointerType === 'touch') return;
    const n = tree[+rune.dataset.rune];
    tooltip.hidden = false;
    tooltip.style.setProperty('--tone', schools[n.school].color);
    tooltip.innerHTML = `<b>${n.name}</b><div>${bonuses(n)}</div><div>${points(n.cost)}</div>`;
    tooltip.style.left = Math.min(event.clientX + 16, innerWidth - tooltip.offsetWidth - 8) + 'px';
    tooltip.style.top = Math.min(event.clientY + 16, innerHeight - tooltip.offsetHeight - 8) + 'px';
  });
  function endDrag() {
    drag = null;
    atlas.classList.remove('dragging');
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  atlas.onpointerleave = () => {
    tooltip.hidden = true;
    previewPath(null);
  };
  atlas.onclick = e => {
    const el = e.target.closest('[data-rune]');
    if (el && !moved) openRune(+el.dataset.rune);
  };
  atlas.onkeydown = e => {
    const el = e.target.closest('[data-rune]');
    if (!el || !['Enter',' '].includes(e.key)) return;
    e.preventDefault();
    openRune(+el.dataset.rune);
  };
}

document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon); });
$('budget').max = maxCost;
$('budget').onchange = e => changeBudget(e.target.valueAsNumber);
$('less').onclick = () => changeBudget(state.budget - 1);
$('more').onclick = () => changeBudget(state.budget + 1);
$('goal').onchange = e => update({ ...state, goal: e.target.value });
$('undo').onclick = () => move(past, future);
$('redo').onclick = () => move(future, past);
$('clear').onclick = () => update({ ...state, pins: new Set(), selected: new Set() });
$('compare').onclick = () => {
  reference = reference ? null : totals(tree, state.selected).stats;
  render();
  if (reference) notify('Referência salva. Mude a build para ver as diferenças.');
};
$('optimize').onclick = () => {
  const weights = goals[state.goal];
  const selected = optimize(tree, state.budget, weights, state.pins);
  if (!selected) return notify('As runas fixadas excedem o limite.');
  const gain = score(totals(tree, selected).stats, weights) - score(totals(tree, state.selected).stats, weights);
  if (gain > 0) update({ ...state, selected });
  notify(gain ? 'Build otimizada. Ganho de ' + gain + ' na pontuação.' : 'A build já tem a melhor pontuação para esta prioridade.');
};
$('guide').onclick = () => $('help').showModal();
$('share').onclick = async () => {
  refresh();
  try {
    await navigator.clipboard.writeText(location.href);
    notify('Link da build copiado.');
  } catch {
    $('url').value = location.href;
    $('copy').showModal();
    $('url').select();
  }
};
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.target.matches('input,select')) return;
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  if (['z','y'].includes(e.key.toLowerCase())) {
    e.preventDefault();
    const redo = e.shiftKey || e.key.toLowerCase() === 'y';
    $(redo ? 'redo' : 'undo').click();
  }
});
window.addEventListener('hashchange', () => {
  const loaded = fromURL();
  if (loaded) update(loaded);
  else notify('Link inválido. Sua seleção foi mantida.');
});
initMap();
render();
if (location.hash && !fromURL()) notify('Link inválido. Abrimos a build de exemplo.');
