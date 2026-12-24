// Draws an attendance report (one group, a week or a month) on a canvas, and turns it into PNG or PDF.
// R = { rtl, lang, inst, title, sub, info: [[label, value]], cols: { num, name, days:[{top, bottom}], sums:[label] , rate }, rows: [{ n, name, marks:[status|''|'·'], sums:[n], rate }], total: { sums, rate }, legend:[[status, sym, label]], footer, sym(status) }
const C = { ink: '#14251d', mute: '#62746c', line: '#e3e9e5', head: '#0b3d2e', gold: '#d9b25a', stripe: '#f7faf8',
  present: ['#e2f4ea', '#1f8a5b'], late: ['#fbf0dc', '#b7791f'], absent: ['#fbe7e8', '#c2414b'], excused: ['#e8ebfa', '#5b6bbf'] };
const FONT = '"IBM Plex Sans Arabic","Noto Sans Arabic","Segoe UI",system-ui,sans-serif';
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };

export async function drawAtt(R) {
  try { await Promise.all([document.fonts.load(`400 14px ${FONT}`), document.fonts.load(`700 14px ${FONT}`)]); } catch (e) { /* system font */ }
  const S = 2, P = 36, month = R.cols.days.length > 8;
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `700 15px ${FONT}`;
  const nameW = Math.min(280, Math.max(160, ...R.rows.map(r => meas.measureText(r.name).width + 28)));
  meas.font = `700 12px ${FONT}`;
  const dayW = month ? 38 : 66, sumW = Math.max(58, ...R.cols.sums.map(x => meas.measureText(x).width + 16)), rateW = Math.max(84, meas.measureText(R.cols.rate).width + 18);
  const widths = [40, nameW, ...R.cols.days.map(() => dayW), ...R.cols.sums.map(() => sumW), rateW];
  const tableW = widths.reduce((a, b) => a + b, 0), W = Math.max(860, tableW + P * 2);
  const rowH = month ? 34 : 42, headH = 54, bandH = R.periodH ? 130 : 112, infoH = 30 * Math.ceil(R.info.length / 2) + 18;
  const H = bandH + infoH + 20 + headH + rowH * (R.rows.length + 1) + 110;
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
  const x = cv.getContext('2d'); x.scale(S, S); x.direction = R.rtl ? 'rtl' : 'ltr'; x.textBaseline = 'middle';
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  // header band
  const g = x.createLinearGradient(0, 0, W, bandH); g.addColorStop(0, '#0b3d2e'); g.addColorStop(1, '#145c45'); x.fillStyle = g; x.fillRect(0, 0, W, bandH);
  x.fillStyle = C.gold; x.fillRect(0, bandH - 4, W, 4);
  const sx = R.rtl ? W - P : P, ex = R.rtl ? P : W - P, start = R.rtl ? 'right' : 'left', end = R.rtl ? 'left' : 'right';
  x.textAlign = start; x.fillStyle = '#fff'; x.font = `700 26px ${FONT}`; x.fillText(R.inst, sx, 38);
  x.fillStyle = C.gold; x.font = `700 17px ${FONT}`; x.fillText(R.title, sx, 74);
  x.textAlign = end; x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `400 13px ${FONT}`; x.fillText(R.sub, ex, 38);
  x.fillStyle = '#fff'; x.font = `700 15px ${FONT}`; x.fillText(R.period, ex, 74);
  if (R.periodH) { x.fillStyle = C.gold; x.font = `700 14px ${FONT}`; x.fillText(R.periodH, ex, 100); }
  // info lines (two per row)
  let y = bandH + 26; x.font = `400 14px ${FONT}`;
  R.info.forEach(([l, v], i) => {
    const col = i % 2, cy = y + Math.floor(i / 2) * 30, cxp = col === 0 ? sx : (R.rtl ? W / 2 - 10 : W / 2 + 10);
    x.textAlign = start; x.fillStyle = C.mute; x.font = `400 14px ${FONT}`; const lw = x.measureText(l + ': ').width;
    x.fillText(l + ': ', cxp, cy); x.fillStyle = C.ink; x.font = `700 14px ${FONT}`; x.fillText(v, R.rtl ? cxp - lw : cxp + lw, cy);
  });
  y = bandH + infoH + 10;
  // columns: logical order start→end
  const left = (W - tableW) / 2, cx = []; let acc = 0;
  widths.forEach((w, i) => { const a = R.rtl ? left + tableW - acc - w : left + acc; cx.push([a, w]); acc += w; });
  const cell = (i, txt, cy, f, col, align) => { const [a, w] = cx[i]; x.font = f; x.fillStyle = col; x.textAlign = align || 'center'; x.fillText(txt, align === start ? (R.rtl ? a + w - 10 : a + 10) : a + w / 2, cy); };
  // table head
  x.fillStyle = '#eef4f0'; rr(x, left, y, tableW, headH, 10); x.fill();
  const heads = ['#', R.cols.name];
  cell(0, '#', y + headH / 2, `700 13px ${FONT}`, C.mute); cell(1, R.cols.name, y + headH / 2, `700 14px ${FONT}`, C.ink, start);
  R.cols.days.forEach((d, j) => { cell(2 + j, d.top, y + headH / 2 - 9, `700 ${month ? 11 : 13}px ${FONT}`, C.ink); cell(2 + j, d.bottom, y + headH / 2 + 11, `400 ${month ? 11 : 12}px ${FONT}`, C.mute); });
  const nd = R.cols.days.length;
  R.cols.sums.forEach((s, j) => cell(2 + nd + j, s, y + headH / 2, `700 12px ${FONT}`, C.ink));
  cell(2 + nd + R.cols.sums.length, R.cols.rate, y + headH / 2, `700 12px ${FONT}`, C.ink);
  y += headH;
  const rowTops = [];
  const mark = (i, st, cy) => {
    const [a, w] = cx[i];
    if (!st) return;
    if (st === '·') { cell(i, '·', cy, `700 16px ${FONT}`, '#a7b4ad'); return; }
    const s = month ? 24 : 30, [bg, fg] = C[st] || ['#eee', '#555'];
    x.fillStyle = bg; rr(x, a + (w - s) / 2, cy - s / 2, s, s, 7); x.fill();
    cell(i, R.sym(st), cy + 1, `700 ${month ? 13 : 16}px ${FONT}`, fg);
  };
  R.rows.forEach((r, k) => {
    rowTops.push(y);
    if (k % 2) { x.fillStyle = C.stripe; x.fillRect(left, y, tableW, rowH); }
    const cy = y + rowH / 2;
    cell(0, String(r.n), cy, `700 13px ${FONT}`, C.mute); cell(1, r.name, cy, `700 14.5px ${FONT}`, C.ink, start);
    r.marks.forEach((m, j) => mark(2 + j, m, cy));
    r.sums.forEach((v, j) => cell(2 + nd + j, String(v), cy, `${v && j === 2 ? 700 : 400} 14px ${FONT}`, v && j === 2 ? C.absent[1] : C.ink));
    cell(2 + nd + r.sums.length, r.rate, cy, `700 14px ${FONT}`, r.rateN != null && r.rateN < 60 ? C.absent[1] : C.present[1]);
    x.strokeStyle = C.line; x.lineWidth = 1; x.beginPath(); x.moveTo(left, y + rowH); x.lineTo(left + tableW, y + rowH); x.stroke();
    y += rowH;
  });
  // total row
  rowTops.push(y);
  x.fillStyle = '#e4f2ec'; x.fillRect(left, y, tableW, rowH);
  cell(1, R.total.label, y + rowH / 2, `700 14px ${FONT}`, C.ink, start);
  R.total.sums.forEach((v, j) => cell(2 + nd + j, String(v), y + rowH / 2, `700 14px ${FONT}`, C.ink));
  cell(2 + nd + R.total.sums.length, R.total.rate, y + rowH / 2, `700 14px ${FONT}`, C.present[1]);
  y += rowH + 30;
  rowTops.push(y - 10);
  // legend
  x.font = `400 13px ${FONT}`; let lx = sx;
  R.legend.forEach(([st, label]) => {
    const s = 22, [bg, fg] = C[st]; const bx = R.rtl ? lx - s : lx;
    x.fillStyle = bg; rr(x, bx, y - s / 2, s, s, 6); x.fill(); x.fillStyle = fg; x.textAlign = 'center'; x.font = `700 13px ${FONT}`; x.fillText(R.sym(st), bx + s / 2, y + 1);
    x.fillStyle = C.ink; x.font = `400 13px ${FONT}`; x.textAlign = start; const tx = R.rtl ? bx - 8 : bx + s + 8; x.fillText(label, tx, y);
    const tw = x.measureText(label).width; lx = R.rtl ? tx - tw - 24 : tx + tw + 24;
  });
  y += 34;
  x.textAlign = 'center'; x.fillStyle = '#9aa8a1'; x.font = `400 12px ${FONT}`; x.fillText(R.footer, W / 2, y);
  return { cv, W, H: y + 24, S, rowTops };
}

const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
export async function attPng(D) {
  const c = document.createElement('canvas'); c.width = D.cv.width; c.height = Math.ceil(D.H * D.S);
  c.getContext('2d').drawImage(D.cv, 0, 0); return toBlob(c, 'image/png');
}
// A small PDF writer: A4 pages, each one JPEG slice of the report; slices end on row boundaries.
export async function attPdf(D) {
  const land = D.W > D.H * 0.9, pw = land ? 841.89 : 595.28, ph = land ? 595.28 : 841.89, m = 24;
  let scale = (pw - m * 2) / D.W;
  const fit = (ph - m * 2) / D.H; if (D.H * scale > ph - m * 2 && fit >= scale * 0.85) scale = fit; // nearly fits: shrink to one page
  const pageH = (ph - m * 2) / scale, ox = (pw - D.W * scale) / 2;
  const cuts = []; let y0 = 0;
  while (y0 < D.H - 1) {
    let y1 = Math.min(D.H, y0 + pageH);
    if (y1 < D.H) { const b = D.rowTops.filter(v => v > y0 + 80 && v <= y1).pop(); if (b) y1 = b; }
    cuts.push([y0, y1]); y0 = y1;
  }
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const put = b => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); len += u.length; };
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); body(); put('\nendobj\n'); };
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const pages = [];
  for (let i = 0; i < cuts.length; i++) {
    const [a, b] = cuts[i], hp = Math.ceil((b - a) * D.S), c = document.createElement('canvas'); c.width = D.cv.width; c.height = hp;
    const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, hp); cx.drawImage(D.cv, 0, -a * D.S);
    pages.push({ jpg: new Uint8Array(await (await toBlob(c, 'image/jpeg', 0.92)).arrayBuffer()), w: c.width, h: hp, dh: (b - a) * scale });
  }
  const n0 = 3;
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${n0 + i * 3} 0 R`).join(' ')}] >>`));
  pages.forEach((p, i) => {
    const pn = n0 + i * 3, cn = pn + 1, im = pn + 2, iw = D.W * scale;
    obj(pn, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im${i} ${im} 0 R >> >> /Contents ${cn} 0 R >>`));
    const s = `q ${iw.toFixed(2)} 0 0 ${p.dh.toFixed(2)} ${ox.toFixed(2)} ${(ph - m - p.dh).toFixed(2)} cm /Im${i} Do Q`;
    obj(cn, () => put(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`));
    obj(im, () => { put(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpg.length} >>\nstream\n`); put(p.jpg); put('\nendstream'); });
  });
  const xref = len, total = n0 + pages.length * 3;
  put(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) put(String(offs[i]).padStart(10, '0') + ' 00000 n \n');
  put(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

// A general report: same header band, info lines, then a table of text cells; a cell may be { st, label } for a coloured status.
// R = { rtl, inst, title, sub, period, periodH, info: [[label, value]], heads: [..], rows: [[cell]], summary: [[status, text]], footer }
export async function drawTable(R) {
  try { await Promise.all([document.fonts.load(`400 14px ${FONT}`), document.fonts.load(`700 14px ${FONT}`)]); } catch (e) { /* system font */ }
  const S = 2, P = 36, rowH = 40, headH = 44, bandH = R.periodH ? 130 : 112, infoH = 30 * Math.ceil(R.info.length / 2) + 18;
  const m = document.createElement('canvas').getContext('2d');
  const tw = (s, f) => { m.font = f; return m.measureText(s).width; };
  const txt = c => typeof c === 'object' ? c.label : String(c);
  const widths = R.heads.map((h, i) => i === 0 ? 40 : Math.min(260, Math.max(tw(h, `700 13px ${FONT}`) + 24, ...R.rows.map(r => tw(txt(r[i]), `400 14px ${FONT}`) + (typeof r[i] === 'object' ? 34 : 24)))));
  let tableW = widths.reduce((a, b) => a + b, 0);
  const W = Math.max(780, tableW + P * 2);
  if (tableW < W - P * 2) { const extra = (W - P * 2 - tableW) / (widths.length - 1); for (let i = 1; i < widths.length; i++) widths[i] += extra; tableW = W - P * 2; }
  const H = bandH + infoH + 20 + headH + rowH * R.rows.length + 120;
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
  const x = cv.getContext('2d'); x.scale(S, S); x.direction = R.rtl ? 'rtl' : 'ltr'; x.textBaseline = 'middle';
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, bandH); g.addColorStop(0, '#0b3d2e'); g.addColorStop(1, '#145c45'); x.fillStyle = g; x.fillRect(0, 0, W, bandH);
  x.fillStyle = C.gold; x.fillRect(0, bandH - 4, W, 4);
  const sx = R.rtl ? W - P : P, ex = R.rtl ? P : W - P, start = R.rtl ? 'right' : 'left', end = R.rtl ? 'left' : 'right';
  x.textAlign = start; x.fillStyle = '#fff'; x.font = `700 26px ${FONT}`; x.fillText(R.inst, sx, 38);
  x.fillStyle = C.gold; x.font = `700 17px ${FONT}`; x.fillText(R.title, sx, 74);
  x.textAlign = end; x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `400 13px ${FONT}`; x.fillText(R.sub, ex, 38);
  x.fillStyle = '#fff'; x.font = `700 15px ${FONT}`; x.fillText(R.period, ex, 74);
  if (R.periodH) { x.fillStyle = C.gold; x.font = `700 14px ${FONT}`; x.fillText(R.periodH, ex, 100); }
  let y = bandH + 26;
  R.info.forEach(([l, v], i) => {
    const col = i % 2, cy = y + Math.floor(i / 2) * 30, cxp = col === 0 ? sx : (R.rtl ? W / 2 - 10 : W / 2 + 10);
    x.textAlign = start; x.fillStyle = C.mute; x.font = `400 14px ${FONT}`; const lw = x.measureText(l + ': ').width;
    x.fillText(l + ': ', cxp, cy); x.fillStyle = C.ink; x.font = `700 14px ${FONT}`;
    let vv = String(v); const room = W / 2 - P - lw - 20; while (vv.length > 3 && x.measureText(vv).width > room) vv = vv.slice(0, -2);
    x.fillText(vv === String(v) ? vv : vv + '…', R.rtl ? cxp - lw : cxp + lw, cy);
  });
  y = bandH + infoH + 10;
  const left = (W - tableW) / 2, cx = []; let acc = 0;
  widths.forEach(w => { cx.push([R.rtl ? left + tableW - acc - w : left + acc, w]); acc += w; });
  const fit = (s, w, f) => { x.font = f; if (x.measureText(s).width <= w) return s; while (s.length > 1 && x.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; };
  const put = (i, s, cy, f, col, center) => { const [a, w] = cx[i]; x.fillStyle = col; x.textAlign = center ? 'center' : start; x.fillText(fit(s, w - 20, f), center ? a + w / 2 : (R.rtl ? a + w - 10 : a + 10), cy); };
  x.fillStyle = '#eef4f0'; rr(x, left, y, tableW, headH, 10); x.fill();
  R.heads.forEach((h, i) => put(i, h, y + headH / 2, `700 13px ${FONT}`, C.ink, i === 0));
  y += headH;
  const rowTops = [];
  R.rows.forEach((r, k) => {
    rowTops.push(y);
    if (k % 2) { x.fillStyle = C.stripe; x.fillRect(left, y, tableW, rowH); }
    const cy = y + rowH / 2;
    r.forEach((c, i) => {
      if (typeof c === 'object') {
        const [a, w] = cx[i], [bg, fg] = C[c.st] || ['#eee', '#555']; x.font = `700 13px ${FONT}`;
        const pw = Math.min(w - 16, x.measureText(c.label).width + 22), px = R.rtl ? a + w - 10 - pw : a + 10;
        x.fillStyle = bg; rr(x, px, cy - 13, pw, 26, 13); x.fill(); x.fillStyle = fg; x.textAlign = 'center'; x.fillText(c.label, px + pw / 2, cy + 1);
      } else put(i, c, cy, i === 0 ? `700 13px ${FONT}` : `${i === 1 ? 700 : 400} 14px ${FONT}`, i === 0 ? C.mute : (c === '—' ? '#a7b4ad' : C.ink), i === 0);
    });
    x.strokeStyle = C.line; x.lineWidth = 1; x.beginPath(); x.moveTo(left, y + rowH); x.lineTo(left + tableW, y + rowH); x.stroke();
    y += rowH;
  });
  y += 30; rowTops.push(y - 10);
  let lx = sx;
  (R.summary || []).forEach(([st, label]) => {
    const [bg, fg] = C[st]; x.font = `700 13px ${FONT}`; const w = x.measureText(label).width + 24, bx = R.rtl ? lx - w : lx;
    x.fillStyle = bg; rr(x, bx, y - 14, w, 28, 14); x.fill(); x.fillStyle = fg; x.textAlign = 'center'; x.fillText(label, bx + w / 2, y + 1);
    lx = R.rtl ? bx - 10 : bx + w + 10;
  });
  y += 40;
  x.textAlign = 'center'; x.fillStyle = '#9aa8a1'; x.font = `400 12px ${FONT}`; x.fillText(R.footer, W / 2, y);
  return { cv, W, H: y + 24, S, rowTops };
}
