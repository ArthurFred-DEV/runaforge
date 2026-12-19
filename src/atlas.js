import { tree, schools } from './tree.js';
import { icon } from './icons.js';

const ring = (r, style = '') => `<circle r="${r}" ${style}/>`;
const repeat = (n, draw) => Array.from({ length: n }, (_, i) =>
  `<g transform="rotate(${360 * i / n})">${draw(i)}</g>`).join('');

function definitions() {
  const brass = ['#956438', '#ffe5a8', '#a87544', '#ce9a56', '#87633e', '#ffdb8c', '#85582f'];
  return `<defs>
    <linearGradient id="metal" x1=".12" y1=".1" x2=".7" y2=".95">
      ${brass.map((color, i) => `<stop offset="${i/(brass.length-1)}" stop-color="${color}"/>`).join('')}
    </linearGradient>
    <radialGradient id="dial">
      <stop stop-color="#173343"/><stop offset=".71" stop-color="#122437"/>
      <stop offset=".98" stop-color="#0a1724"/><stop offset="1" stop-color="#04101c"/>
    </radialGradient>
    <filter id="bloom" x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation="3"/>
    </filter>
    ${schools.map(({color}, i) => `
      <radialGradient id="fog${i}">
        <stop stop-color="${color}" stop-opacity=".15"/>
        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="gem${i}" cx=".35" cy=".3" r=".72">
        <stop stop-color="#ffffdd"/><stop offset=".4" stop-color="${color}"/>
        <stop offset=".82" stop-color="${color}"/><stop offset="1" stop-color="#121e25"/>
      </radialGradient>`).join('')}
  </defs>`;
}

function astrolabe() {
  const ticks = repeat(120, i => `<path d="M0 -341v${i % 5 ? 5 : 10}"/>`);
  const points = repeat(6, () => `
    <path d="M0 -351L7 -334L0 -318L-7 -334Z" fill="#101c28" stroke="#e5b45e"/>
    <path d="M0 -346L3 -334L0 -324L-3 -334Z" fill="#f8cc79" stroke="none"/>`);
  const inner = repeat(3, () => `
    <path d="M0 62V293 M-231 133L0 -266L231 133Z" opacity=".38"/>
    <path d="M-251 -144Q0 -305 251 -144 M-163 -94Q0 -164 163 -94" stroke-dasharray="2 5"/>`);
  const labels = schools.map(({label, color},i) => `
    <g transform="translate(${[0,146,-146][i]} ${[-168,84,84][i]})" fill="${color}">
      <text text-anchor="middle" y="5">${label.toUpperCase()}</text>
      <path d="M-18 13H-4M4 13H18M-2 13L0 11L2 13L0 15Z" stroke="currentColor"/>
    </g>`).join('');
  return `<g fill="none" stroke="#ad9160" stroke-width=".8">
    ${ring(344, 'fill="#0b141d" stroke="url(#metal)" stroke-width="4"')}
    ${ring(341)}
    ${ring(331, 'stroke-width="2" stroke="url(#metal)"')}
    ${ticks}
    ${ring(327, 'fill="url(#dial)"')}
    ${schools.map((s,i) => `<g transform="rotate(${i*120})">
      <ellipse rx="225" ry="135" cy="-178" fill="url(#fog${i})" stroke="none"/>
      <path d="M-273 -168A320 320 0 0 1 273 -168" stroke="${s.color}" opacity=".65"/>
    </g>`).join('')}
    <g opacity=".52">
      ${[91,151,222,296].map(r => ring(r)).join('')}
      ${[109,190,261].map(r => ring(r, 'stroke-dasharray="1 5"')).join('')}
      ${inner}
    </g>
    ${points}
  </g><g class="school-labels">${labels}</g>`;
}

function compass() {
  const rays = repeat(8, i => {
    const tip = i % 2 ? 35 : 55;
    return `<path d="M0 -${tip}L8 -10L0 -16L-8 -10Z" fill="#805833"/>
      <path d="M0 -${tip}V-16L-8 -10Z" fill="#fbd897"/>`;
  });
  return `<g fill="none" stroke="#dcb66e" stroke-width=".85">
    ${ring(55, 'fill="#101d27" stroke="url(#metal)" stroke-width="3"')}
    ${ring(50, 'stroke-dasharray="1 3" stroke-width="4"')}
    ${ring(46)}${ring(32)}${rays}
    ${ring(16, 'fill="#142432" stroke-width="2"')}
    <path d="M0 -14L10 0L0 14L-10 0Z" fill="#fff0b0" filter="url(#bloom)"/>
    <path d="M0 -14L10 0L0 14L-10 0Z" fill="#ffcf68"/>
    <path d="M0 -14L10 0L0 14L4 0Z" fill="#985e22"/>
    <path d="M0 -14L-10 0H4Z" fill="#fff9d9"/>
  </g>`;
}

function edge(n) {
  const parent = tree[n.parent];
  const d = `M${parent.x} ${parent.y}L${n.x} ${n.y}`;
  return `<g class="edge" data-edge="${n.id}" style="color:${schools[n.school].color}">
    <path stroke="#07111e" d="${d}" stroke-width="5"/>
    <path class="halo" d="${d}" stroke-width="7"/>
    <path d="${d}" stroke-width="2.6"/>
    <path d="${d}" stroke-width=".9" stroke="#fff" class="hot"/>
  </g>`;
}

// Price is visible even in monochrome: round cameos, bevelled squares and crown jewels.
function setting(cost, r, style) {
  if (cost === 1) return ring(r, style);
  const cuts = cost === 2 ? 4 : 6;
  const points = [];
  for (let i = 0; i < cuts; i++) {
    for (const delta of [-.16, .16]) {
      const angle = 2 * Math.PI * i / cuts + delta;
      const size = r * (cost === 2 ? 1.19 : 1.06);
      points.push(`${(Math.sin(angle)*size).toFixed(1)},${(Math.cos(angle)*size).toFixed(1)}`);
    }
  }
  return `<polygon points="${points.join(' ')}" ${style}/>`;
}

function rune(n) {
  const s = schools[n.school], r = [0,18,21,24][n.cost], size = r * 1.15;
  const crown = n.cost === 3 ? repeat(6, () => '<path d="M0 -33L5 -23H-5Z" fill="url(#metal)"/>') : '';
  return `<g data-rune="${n.id}" tabindex="0" role="button" class="rune"
      transform="translate(${n.x} ${n.y})" style="--tone:${s.color}">
    ${ring(r + 10, 'fill="transparent"')}
    ${ring(r + 5, 'class="halo" stroke-width="6"')}
    ${ring(r + 10, 'class="focus" stroke-dasharray="3 4"')}
    ${crown}
    ${setting(n.cost, r+1, 'fill="#0b1724" stroke="currentColor" stroke-width="1.6"')}
    ${setting(n.cost, r-2, 'class="seat" stroke-width=".8" stroke="currentColor"')}
    ${setting(n.cost, r-2, `class="stone" fill="url(#gem${n.school})"`)}
    ${icon(n.icon, size, -size/2, -size/2)}
    <g class="pin" transform="translate(${r-3} ${3-r})">
      <circle r="10" stroke="#120e09" fill="#ffdb91"/>
      ${icon('pin', 15, -7.5, -7.5)}
    </g>
  </g>`;
}

export function drawAtlas(svg) {
  const nodes = tree.slice(1);
  svg.innerHTML = definitions() + astrolabe() + nodes.map(edge).join('') + compass() + nodes.map(rune).join('');
}
