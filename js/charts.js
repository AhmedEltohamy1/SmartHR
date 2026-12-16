/* ==========================================================================
   SmartHR — Lightweight SVG charts (no dependencies)
   ========================================================================== */
'use strict';

const Chart = {
  /* Donut with center label */
  donut(data, { size = 190, thickness = 22, center, sub, gap = 2.2 } = {}) {
    const total = data.reduce((a, d) => a + d.value, 0) || 1;
    const r = size / 2 - thickness / 2;
    const c = size / 2;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    const segs = data.map((d) => {
      const frac = d.value / total;
      const len = Math.max(0, frac * circ - gap);
      const s = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${thickness}"
        stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}" stroke-linecap="round"
        transform="rotate(-90 ${c} ${c})"><title>${esc(d.label)}: ${d.value}</title></circle>`;
      offset += frac * circ;
      return s;
    }).join('');
    return `<div class="donut-wrap" style="width:${size}px;max-width:100%">
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img">
        <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line-2)" stroke-width="${thickness}"/>
        ${segs}
      </svg>
      ${center != null ? `<div class="donut-center"><strong>${center}</strong><span>${esc(sub || '')}</span></div>` : ''}
    </div>`;
  },

  /* Horizontal bars with labels on the right (RTL) */
  barsH(items, { max, height = 9, gap = 13, showValue = true } = {}) {
    const m = max || Math.max(...items.map((i) => i.value), 1);
    const rows = items.map((it) => {
      const w = Math.max(2, (it.value / m) * 100);
      return `<div style="margin-bottom:${gap}px">
        <div class="bar-row">
          <span class="bar-label">${esc(it.label)}</span>
          ${showValue ? `<span class="bar-val">${fmtNum(it.value)}</span>` : ''}
        </div>
        <div class="progress" style="height:${height}px">
          <span style="width:${w}%;background:${it.color || 'var(--brand)'}"></span>
        </div>
      </div>`;
    }).join('');
    return `<div class="chart" style="width:100%">${rows}</div>`;
  },

  /* Vertical bars */
  barsV(labels, values, { height = 160, color = 'var(--brand)', color2 = null, suffix = '', showGrid = true } = {}) {
    const w = Math.max(280, labels.length * 46);
    const max = Math.max(...values, 1) * 1.15;
    const pad = 26, top = 14;
    const bw = (w - pad * 2) / labels.length;
    const grid = [0, .25, .5, .75, 1].map((f) => {
      const y = top + (height - top - 22) * (1 - f);
      return `${showGrid ? `<line class="grid-line" x1="${pad}" x2="${w - pad}" y1="${y}" y2="${y}"/>` : ''}`;
    }).join('');
    const bars = values.map((v, i) => {
      const h = Math.max(2, ((height - top - 22) * v) / max);
      const x = pad + i * bw + bw * 0.22;
      const y = height - 22 - h;
      return `<rect x="${x}" y="${y}" width="${bw * 0.56}" height="${h}" rx="5" fill="${color2 && i === values.length - 1 ? color2 : color}">
        <title>${esc(labels[i])}: ${fmtNum(v)}${suffix}</title></rect>
        <text class="c-label" x="${x + bw * 0.28}" y="${height - 6}" text-anchor="middle">${esc(labels[i])}</text>`;
    }).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${height}" preserveAspectRatio="none" style="width:100%;height:${height}px">${grid}${bars}</svg>`;
  },

  /* Multi-series line / area chart */
  lines(labels, series, { height = 200, smooth = true, area = true, suffix = '' } = {}) {
    const w = Math.max(320, labels.length * 54);
    const padL = 8, padR = 8, padT = 14, padB = 26;
    const all = series.flatMap((s) => s.values);
    let max = Math.max(...all, 1) * 1.06;
    let min = Math.min(...all, 0);
    if (max - min < max * 0.18) min = Math.max(0, min - max * 0.12);
    max *= 1.02;
    const innerH = height - padT - padB;
    const stepX = labels.length > 1 ? (w - padL - padR) / (labels.length - 1) : 0;
    const pts = (vals) => vals.map((v, i) => [padL + i * stepX, padT + innerH - ((v - min) / (max - min || 1)) * innerH]);
    const path = (p) => {
      if (!smooth) return p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
      let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
      for (let i = 1; i < p.length; i++) {
        const [x0, y0] = p[i - 1], [x1, y1] = p[i];
        const cx = (x0 + x1) / 2;
        d += ` C${cx.toFixed(1)},${y0.toFixed(1)} ${cx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
      }
      return d;
    };
    const grid = [0, .5, 1].map((f) => {
      const y = padT + innerH * f;
      return `<line class="grid-line" x1="0" x2="${w}" y1="${y}" y2="${y}"/>`;
    }).join('');
    const areas = area ? series.map((s) => {
      const p = pts(s.values);
      return `<path d="${path(p)} L${p[p.length - 1][0].toFixed(1)},${padT + innerH} L${p[0][0].toFixed(1)},${padT + innerH} Z" fill="${s.color}" opacity=".08"/>`;
    }).join('') : '';
    const lines = series.map((s) => {
      const p = pts(s.values);
      return `<path d="${path(p)}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        ${p.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="var(--card)" stroke="${s.color}" stroke-width="2"><title>${esc(labels[i])}: ${fmtNum(s.values[i])}${suffix}</title></circle>`).join('')}`;
    }).join('');
    const xlab = labels.map((l, i) => `<text class="c-label" x="${(padL + i * stepX).toFixed(1)}" y="${height - 7}" text-anchor="middle">${esc(l)}</text>`).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${height}" preserveAspectRatio="none" style="width:100%;height:${height}px">${grid}${areas}${lines}${xlab}</svg>`;
  },

  /* Stacked horizontal bar (single row) */
  stacked(segments, { height = 26, radius = 8 } = {}) {
    const total = segments.reduce((a, s) => a + s.value, 0) || 1;
    return `<div style="display:flex;height:${height}px;border-radius:${radius}px;overflow:hidden;background:var(--line-2)">
      ${segments.map((s) => `<div style="width:${(s.value / total) * 100}%;background:${s.color}" title="${esc(s.label)}: ${fmtNum(s.value)}"></div>`).join('')}
    </div>`;
  },

  /* Circular progress ring */
  ring(percent, { size = 76, stroke = 8, color = 'var(--brand)', label = '', sub = '' } = {}) {
    const r = (size - stroke) / 2, c = size / 2, circ = 2 * Math.PI * r;
    const len = (Math.min(100, percent) / 100) * circ;
    return `<div style="position:relative;display:inline-grid;place-items:center;width:${size}px;height:${size}px">
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
        <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line-2)" stroke-width="${stroke}"/>
        <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
          stroke-dasharray="${len} ${circ - len}" transform="rotate(-90 ${c} ${c})"/>
      </svg>
      <div style="position:absolute;text-align:center;line-height:1.15">
        <strong style="display:block;font-size:${size / 4.4}px;color:var(--ink);font-weight:800">${label || percent + '%'}</strong>
        ${sub ? `<span style="font-size:9px;color:var(--muted)">${esc(sub)}</span>` : ''}
      </div>
    </div>`;
  },

  /* Tiny spark bars for KPI cards */
  spark(values, { color = 'var(--brand)', height = 26, width = 58 } = {}) {
    const max = Math.max(...values, 1);
    const bw = width / values.length;
    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">
      ${values.map((v, i) => {
        const h = Math.max(3, (v / max) * height);
        return `<rect x="${(i * bw + 1).toFixed(1)}" y="${(height - h).toFixed(1)}" width="${(bw - 2.4).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${color}" opacity="${0.35 + (i / values.length) * 0.65}"/>`;
      }).join('')}
    </svg>`;
  },

  /* Heat map: rows = weeks x days */
  heat(values, { rows = 5, cols = 7, cell = 14, gap = 3 } = {}) {
    const w = cols * (cell + gap), h = rows * (cell + gap);
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${w}px" class="chart">
      ${values.map((v, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        const op = 0.12 + v * 0.88;
        return `<rect x="${c * (cell + gap)}" y="${r * (cell + gap)}" width="${cell}" height="${cell}" rx="4" fill="var(--brand)" opacity="${op.toFixed(2)}"><title>${v}</title></rect>`;
      }).join('')}
    </svg>`;
  },
};
