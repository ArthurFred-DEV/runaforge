import { tree, schools } from './tree.js';
import { icon } from './icons.js';

const ring = (r, style = '') => `<circle r="${r}" ${style}/>`;
const repeat = (n, draw) => Array.from({ length: n }, (_, i) =>
  `<g transform="rotate(${360 * i / n})">${draw(i)}</g>`).join('');

function astrolabe() {
  return `<g fill="none" stroke="#dcb577" stroke-width=".65" opacity=".42">
    ${[61, 91, 151, 222, 296, 325, 332].map(r => ring(r)).join('')}
    ${[112, 192, 266, 338].map(r => ring(r, 'stroke-dasharray="1 6"')).join('')}
    ${repeat(180, i => `<path d="M0 -332v${i % 5 ? 3 : 8}"/>`)}
    ${repeat(12, i => `<path d="M0 -321V-314L3 -309L0 -303L-3 -309L0 -314 M0 -277V-250"
      opacity="${i % 2 ? '.65' : 1}"/>`)}
    ${repeat(3, () => '<path d="M0 63V321 M-265 153L0 -306L265 153Z" opacity=".33"/>')}
    ${repeat(6, () => '<path d="M0 -347L4 -333L0 -321L-4 -333Z" fill="#fdda91"/>')}
    </g>` + schools.map((school, i) => `
      <g transform="rotate(${i * 120})" fill="none" stroke="${school.color}">
        <path d="M-265 -188A325 325 0 0 1 265 -188" opacity=".7"/>
        <path d="M-217 -125Q0 -240 217 -125M-130 -75Q0 -132 130 -75" stroke-dasharray="2 7" opacity=".38"/>
      </g>`).join('');
}

function center() {
  return `<g stroke="#e8bf77" fill="none">
    ${ring(55, 'fill="#100f19"')}
    ${ring(51, 'stroke-dasharray="1 4" stroke-width="3"')}
    ${ring(46)} ${ring(30, 'opacity=".5"')}
    ${repeat(8, i => `<path d="M0 -${i % 2 ? 36 : 60}L9 -9L0 -17L-9 -9Z" fill="#342c27"/>
      <path d="M0 -${i % 2 ? 36 : 60}V-18L-9 -9Z" fill="#ebc881"/>`)}
    <path d="M0 -21L13 0L0 21L-13 0Z" fill="#ffdf97" filter="url(#bloom)"/>
    <path d="M0 -21L13 0L0 21L-13 0Z" fill="#ffefc9"/>
    <path d="M0 -21L13 0L0 21L5 0Z" fill="#c99142"/>
    </g>`;
}

export function drawAtlas(svg) {
  const nodes = tree.slice(1);
  svg.innerHTML = `<defs>
    <filter id="bloom" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>
    ${schools.map((s,i) => `<radialGradient id="fog${i}"><stop stop-color="${s.color}" stop-opacity=".15"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></radialGradient>
      <radialGradient id="ink${i}"><stop stop-color="#161324"/><stop offset=".65" stop-color="#171323"/><stop offset="1" stop-color="${s.color}" stop-opacity=".6"/></radialGradient>`).join('')}
    </defs>
    ${schools.map((_,i) => `<ellipse rx="253" ry="168" cy="-193" transform="rotate(${120*i})" fill="url(#fog${i})"/>`).join('')}
    ${astrolabe()}
    ${nodes.map(n => {
      const parent = tree[n.parent];
      const d = 'M' + parent.x + ' ' + parent.y + 'L' + n.x + ' ' + n.y;
      return `<g class="edge" data-edge="${n.id}" style="color:${schools[n.school].color}">
        <path class="halo" d="${d}" stroke-width="8"/><path d="${d}" stroke-width="2"/>
        <path d="${d}" stroke-width=".7" stroke="#fff" class="hot"/></g>`;
    }).join('')}
    ${center()}
    ${nodes.map(n => {
      const s = schools[n.school], r = [0,17,21,26][n.cost], size = r * 1.13;
      return `<g data-rune="${n.id}" tabindex="0" role="button" class="rune" transform="translate(${n.x} ${n.y})" style="--tone:${s.color}">
        ${ring(r + 8, 'fill="transparent"')}
        ${ring(r + 2, 'class="halo" stroke-width="5"')}
        ${ring(r + 4, 'class="focus" stroke-dasharray="3 4"')}
        ${n.cost > 1 ? repeat(4, () => `<path d="M0 -${r+6}L6 -${r-2}H-6Z" fill="currentColor"/>`) : ''}
        ${ring(r, 'fill="#100f1d" stroke="currentColor" stroke-width="1.6"')}
        ${ring(r - 3, `class="inner" fill="url(#ink${n.school})" stroke="currentColor" stroke-width=".6"`)}
        ${icon(n.icon, size, -size/2, -size/2)}
        <g class="pin" transform="translate(${r-3} ${3-r})"><circle r="9" fill="#f7d695"/>${icon('pin',13,-6.5,-6.5)}</g>
        </g>`;
    }).join('')}`;
}

// Seeded star field keeps the atlas identical when the viewport changes.
export function sky(canvas) {
  const ctx = canvas.getContext('2d');
  let seed = 11;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 2400; i++) {
    const x = random() * canvas.width, y = random() * canvas.height;
    const r = random() ** 4 * 1.45 + .35;
    ctx.fillStyle = i % 3 ? '#c1d6ff' : '#ffe0a2';
    ctx.globalAlpha = .17 + random() * .62;
    if (i % 68 === 0) {
      ctx.fillRect(x - 6, y, 13, 1);
      ctx.fillRect(x, y - 6, 1, 13);
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }
}
