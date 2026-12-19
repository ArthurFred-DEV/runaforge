// One fixed-seed illustration per load. Coordinates describe the whole panorama,
// with the observatory and crescent framing the left side of the instrument.
export function paintNight(canvas) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  let seed = 13;
  const roll = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const gradient = (g, ...colors) => {
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  };
  const shape = (fill, points) => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  rect(gradient(ctx.createLinearGradient(0, 0, 0, height),
    '#071420', '#123347', '#2f5560', '#ba8462', '#182835'), 0, 0, width, height);
  for (let i = 0; i < 1900; i++) {
    const x = roll() * width, y = roll() * height * .67;
    const size = roll() ** 5 * 2.9 + .8;
    ctx.globalAlpha = (.25 + .74 * roll()) * (1 - y / height);
    if (i % 34 === 0) {
      shape('#fff5d0', [[x - 7, y], [x-1,y-1], [x,y-10], [x+1,y-1],
        [x+7,y], [x+1,y+1], [x,y+10], [x-1,y+1]]);
    } else rect(i % 3 ? '#f8e2b2' : '#d1edff', x, y, size, size);
  }
  ctx.globalAlpha = 1;

  // Thin cloud banks
  for (let n = 0; n < 31; n++) {
    const x = roll() * width, y = 210 + roll() * 750;
    const length = roll() * 230 + 105;
    const points = [];
    for (let i = -1; i <= 1; i += .04) {
      points.push([x + i * length, y - (16 + roll()*10) * (1 - Math.abs(i)) + 6 * Math.cos(i*8)]);
    }
    shape(n % 2 ? '#e7c79311' : '#bedbdf14', points);
  }

  // Subdivide ridge segments for angular rock, then light their inward faces.
  function jagged(a, b, depth, range) {
    if (!depth) return [a];
    const middle = [(a[0]+b[0])/2, (a[1]+b[1])/2 + (roll()-.5)*range];
    return [...jagged(a, middle, depth-1, range*.64), ...jagged(middle, b, depth-1, range*.64)];
  }
  function ridge(knots, shade, light) {
    const peaks = [];
    for (let i = 1; i < knots.length; i++) {
      peaks.push(...jagged(knots[i-1], knots[i], 5, 65));
    }
    peaks.push(knots.at(-1));
    shape(shade, [...peaks, [width,height], [0,height]]);
    ctx.save();
    ctx.clip();
    for (let i = 1; i < peaks.length; i++) {
      const [x,y] = peaks[i], previous = peaks[i-1];
      if ((x < width/2) !== (y > previous[1])) continue;
      const run = 20 + roll()*80;
      const direction = x < width/2 ? -1 : 1;
      shape(light, [previous, [x,y], [x+direction*run*.29,y+run*.6], [x+direction*run, y+run*(.6 + roll())]]);
    }
    ctx.restore();
  }
  ridge([[0,580],[84,510],[265,720],[400,555],[886,869],[1340,643],[1460,475],[1620,655],[width,600]],
    '#476170','#fbd5a265');
  ridge([[0,650],[255,837],[510,640],[990,910],[1320,820],[1500,652],[width,806]],
    '#344a5b','#d7ab855e');
  ridge([[0,723],[189,880],[409,810],[650,1020],[1190,945],[1509,893],[width,749]],
    '#1e3748','#bf998248');

  // Stone towers, pointed roofs, windows and a swallowtail pennant.
  function tower(x, base, h, w, flag = false) {
    const ink = '#102231', top = base - h;
    rect(ink, x-w/2, top, w, h);
    rect('#233847', x+w*.22, top, w*.28, h);
    rect(ink, x-w*.62, top, w*1.24, 10);
    shape('#0b1b2a', [[x-w*.69,top],[x-w*.3,top-24],[x,top-w*1.8],[x+w*.34,top-24],[x+w*.69,top]]);
    shape('#334052', [[x,top-w*1.8],[x+w*.34,top-24],[x+w*.69,top],[x+w*.28,top]]);
    const tip = top - w*1.8;
    rect(ink, x-1.5, tip-42, 3, 56);
    if (flag) shape('#b46542', [[x,tip-40],[x+28,tip-45],[x+65,tip-38],
      [x+44,tip-32],[x+60,tip-22],[x+32,tip-27],[x,tip-21]]);
    for (let y = top + 25; y < base - 10; y += 44) {
      for (let dx = -1; dx <= 1; dx++) {
        rect(roll() > .55 ? '#efaf5e' : '#040e1d', x+dx*w*.25, y, 4, 12);
      }
    }
  }
  tower(74, 990, 258, 52);
  tower(140, 997, 345, 65, true);
  tower(216, 978, 180, 44);
  tower(113, 998, 172, 78);
  tower(177, 970, 141, 49);

  // The nearest trees are darker, irregular and grouped along the cliffs.
  function pine(x, y, h, color) {
    const outline = [];
    for (let i = 0; i < 12; i++) {
      const side = (.05 + .2 * i/12) * (.55 + roll()*.5);
      outline.push([side, (i+2)/14], [side*.42, (i+1.4)/14]);
    }
    const branch = direction => outline.map(([dx,dy]) => [x + dx*h*direction, y-h + dy*h]);
    rect(color, x-h*.016, y-h*.48, h*.032, h*.48);
    shape(color, [[x,y-h], ...branch(1), ...branch(-1).reverse()]);
  }
  for (const [offset, color, size] of [[900,'#112433',110],[1040,'#0a1925',210],[1170,'#06121b',340]]) {
    const bed = [];
    for (let x = 0; x <= width + 20; x += 12) {
      const y = offset + Math.sin(Math.PI * x/width) * 245 + 35 * Math.cos(x/64) + roll()*24;
      bed.push([x,y]);
      if (offset > 900 || x > 240 || x < 50) pine(x, y+20, size*(.3+roll()*.8), color);
    }
    shape(color, [...bed, [width,height], [0,height]]);
  }
}
