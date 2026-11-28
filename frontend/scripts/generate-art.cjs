/*
 * HW Rental - sayfa görsellerini üreten script.
 * Tüm görseller kodla çizilir (SVG) ve public/images altına webp/jpg olarak yazılır.
 * Çalıştırma:  node scripts/generate-art.cjs
 * Renkleri değiştirmek için aşağıdaki C nesnesini düzenleyin.
 */
const path = require('path')
const sharp = require('sharp')

const OUT = path.join(__dirname, '..', 'public', 'images')
const C = {
  ink: '#050814', night: '#0A1020', deep: '#0B1640', brand: '#2F5BFF', brandDark: '#1836B8',
  cyan: '#00C2FF', ice: '#BFEFFF', white: '#FFFFFF', tail: '#FF3D6E', amber: '#FFB547',
}

// Deterministik rastgele (her çalıştırmada aynı görsel)
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const R = (a, b) => a + rnd() * (b - a)

const defs = `
  <filter id="blur4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="blur10" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="blur30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="blur80" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="80"/></filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.06 0"/></filter>
  <radialGradient id="vignette" cx="50%" cy="45%" r="75%">
    <stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.75"/>
  </radialGradient>
`
const grain = (w, h) => `<rect width="${w}" height="${h}" filter="url(#grain)" opacity="0.9"/>`
const vignette = (w, h) => `<rect width="${w}" height="${h}" fill="url(#vignette)"/>`

function stars(w, h, n, maxY) {
  let s = ''
  for (let i = 0; i < n; i++) {
    const r = rnd() < 0.08 ? R(1.2, 2) : R(0.4, 1.1)
    s += `<circle cx="${R(0, w).toFixed(1)}" cy="${R(0, maxY).toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${R(0.25, 0.9).toFixed(2)}"/>`
  }
  return s
}

function skyline(w, baseY, color, minH, maxH, windows = true) {
  let x = -20, s = '', win = ''
  while (x < w + 20) {
    const bw = R(28, 90), bh = R(minH, maxH)
    s += `<rect x="${x.toFixed(1)}" y="${(baseY - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}"/>`
    if (rnd() < 0.15) s += `<rect x="${(x + bw / 2 - 1).toFixed(1)}" y="${(baseY - bh - R(20, 50)).toFixed(1)}" width="2" height="${R(20, 50).toFixed(1)}"/>`
    if (windows) {
      for (let wy = baseY - bh + 8; wy < baseY - 6; wy += 9) {
        for (let wx = x + 5; wx < x + bw - 5; wx += 8) {
          if (rnd() < 0.16) win += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="3" height="4" fill="${rnd() < 0.7 ? C.ice : C.amber}" opacity="${R(0.35, 0.9).toFixed(2)}"/>`
        }
      }
    }
    x += bw + R(-6, 4)
  }
  return `<g fill="${color}">${s}</g>${win}`
}

function mountains(w, baseY, amp, color, opacity = 1, step = 60) {
  let d = `M0 ${baseY}`
  for (let x = 0; x <= w + step; x += step) d += ` L${x} ${(baseY - R(amp * 0.3, amp)).toFixed(1)}`
  d += ` L${w} ${baseY + 400} L0 ${baseY + 400} Z`
  return `<path d="${d}" fill="${color}" opacity="${opacity}"/>`
}

// Yan profil spor sedan (sağa bakıyor). Zemin y=0, yukarı negatif.
function car({ x, y, scale = 1, body = '#0D1426', glow = C.brand, id = 'car', tint = '#5A72C0' }) {
  const bodyPath = `M18 -36 L8 -92 Q10 -104 42 -112 L190 -134 Q250 -196 340 -204 L470 -206 Q545 -198 640 -142
    L820 -122 Q890 -114 904 -92 L908 -52 Q906 -36 884 -34 L820 -32 A80 80 0 0 0 660 -32 L242 -32 A80 80 0 0 0 82 -32 Z`
  const glass = `M214 -138 Q262 -186 340 -192 L466 -194 Q530 -188 606 -144 Z`
  const wheel = (cx) => `
    <circle cx="${cx}" cy="-34" r="66" fill="#05070D"/>
    <circle cx="${cx}" cy="-34" r="44" fill="url(#rim-${id})"/>
    ${[0, 72, 144, 216, 288].map((a) => `<rect x="${cx - 3}" y="-76" width="6" height="40" rx="3" fill="#2A3554" transform="rotate(${a} ${cx} -34)"/>`).join('')}
    <circle cx="${cx}" cy="-34" r="11" fill="#3A4668"/>
    <circle cx="${cx}" cy="-34" r="64" fill="none" stroke="${glow}" stroke-opacity="0.35" stroke-width="2"/>`
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <defs>
      <linearGradient id="body-${id}" x1="0" y1="-210" x2="0" y2="-30" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="${tint}"/><stop offset="0.35" stop-color="#22346E"/><stop offset="0.7" stop-color="${body}"/><stop offset="1" stop-color="#03050B"/>
      </linearGradient>
      <linearGradient id="glass-${id}" x1="214" y1="-190" x2="606" y2="-140" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#0B1230"/><stop offset="0.55" stop-color="#1B2C66"/><stop offset="1" stop-color="#06091A"/>
      </linearGradient>
      <radialGradient id="rim-${id}"><stop offset="0" stop-color="#5D6B92"/><stop offset="1" stop-color="#111A30"/></radialGradient>
      <linearGradient id="rimlight-${id}" x1="0" x2="1"><stop offset="0" stop-color="${glow}" stop-opacity="0"/><stop offset="0.5" stop-color="${C.cyan}"/><stop offset="1" stop-color="${glow}" stop-opacity="0.2"/></linearGradient>
    </defs>
    <ellipse cx="460" cy="0" rx="520" ry="26" fill="#000" opacity="0.65" filter="url(#blur10)"/>
    <ellipse cx="460" cy="2" rx="470" ry="10" fill="${glow}" opacity="0.35" filter="url(#blur10)"/>
    <path d="${bodyPath}" fill="url(#body-${id})"/>
    <path d="${glass}" fill="url(#glass-${id})"/>
    <path d="M300 -190 L330 -140" stroke="#000" stroke-opacity="0.35" stroke-width="10"/>
    <path d="M60 -78 L880 -86" stroke="${C.ice}" stroke-opacity="0.12" stroke-width="2"/>
    <path d="M190 -134 Q250 -196 340 -204 L470 -206 Q545 -198 640 -142 L820 -122 Q890 -114 904 -92" fill="none" stroke="url(#rimlight-${id})" stroke-width="3"/>
    <path d="M190 -134 Q250 -196 340 -204 L470 -206 Q545 -198 640 -142" fill="none" stroke="${C.cyan}" stroke-width="8" opacity="0.35" filter="url(#blur10)"/>
    <path d="M872 -104 L904 -98 L902 -88 L866 -94 Z" fill="${C.ice}"/>
    <ellipse cx="910" cy="-96" rx="70" ry="16" fill="${C.cyan}" opacity="0.55" filter="url(#blur10)"/>
    <path d="M10 -96 L46 -106 L46 -98 L12 -88 Z" fill="${C.tail}"/>
    <ellipse cx="20" cy="-96" rx="30" ry="10" fill="${C.tail}" opacity="0.6" filter="url(#blur10)"/>
    ${wheel(162)}${wheel(740)}
  </g>`
}

function lightTrails(w, h, vx, vy) {
  let s = ''
  const colors = [C.brand, C.cyan, C.white, C.cyan, C.brand, C.tail, C.amber]
  for (let i = 0; i < 26; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const startX = vx + side * R(w * 0.15, w * 0.75)
    const startY = h + R(10, 80)
    const c1x = vx + side * R(w * 0.05, w * 0.4), c1y = vy + R(h * 0.15, h * 0.35)
    const col = side < 0 ? colors[Math.floor(R(0, 5))] : (rnd() < 0.6 ? C.tail : C.amber)
    const width = R(1.5, 6)
    const d = `M${startX.toFixed(0)} ${startY.toFixed(0)} Q${c1x.toFixed(0)} ${c1y.toFixed(0)} ${(vx + side * R(4, 30)).toFixed(0)} ${(vy + R(2, 10)).toFixed(0)}`
    s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${(width * 4).toFixed(1)}" opacity="0.18" filter="url(#blur10)"/>`
    s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${width.toFixed(1)}" opacity="${R(0.55, 0.95).toFixed(2)}" stroke-linecap="round"/>`
  }
  return s
}

function road(w, h, vx, vy) {
  let lanes = ''
  for (let i = 0; i < 14; i++) {
    const t0 = Math.pow(i / 14, 1.9), t1 = Math.pow((i + 0.45) / 14, 1.9)
    const y0 = vy + (h - vy) * t0, y1 = vy + (h - vy) * t1
    const hw0 = 1 + 9 * t0, hw1 = 1 + 9 * t1
    lanes += `<path d="M${vx - hw0} ${y0} L${vx + hw0} ${y0} L${vx + hw1} ${y1} L${vx - hw1} ${y1} Z" fill="${C.ice}" opacity="${(0.15 + 0.6 * t1).toFixed(2)}"/>`
  }
  return `<defs><linearGradient id="asphalt" x1="0" y1="${vy}" x2="0" y2="${h}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0B1230"/><stop offset="1" stop-color="#02040A"/></linearGradient></defs>
    <path d="M${vx - 8} ${vy} L${vx + 8} ${vy} L${w * 1.3} ${h} L${-w * 0.3} ${h} Z" fill="url(#asphalt)"/>
    <path d="M${vx - 8} ${vy} L${-w * 0.3} ${h}" stroke="${C.brand}" stroke-opacity="0.5" stroke-width="3"/>
    <path d="M${vx + 8} ${vy} L${w * 1.3} ${h}" stroke="${C.brand}" stroke-opacity="0.5" stroke-width="3"/>
    ${lanes}`
}

function sky(w, h, horizon, glowColor = C.brand) {
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="${horizon}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${C.ink}"/><stop offset="0.55" stop-color="${C.night}"/><stop offset="1" stop-color="${C.deep}"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="${C.ink}"/>
    <rect width="${w}" height="${horizon + 2}" fill="url(#sky)"/>
    <ellipse cx="${w / 2}" cy="${horizon}" rx="${w * 0.55}" ry="${h * 0.16}" fill="${glowColor}" opacity="0.55" filter="url(#blur80)"/>
    <ellipse cx="${w / 2}" cy="${horizon}" rx="${w * 0.25}" ry="${h * 0.05}" fill="${C.cyan}" opacity="0.45" filter="url(#blur30)"/>`
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`

// ---------------- SAHNELER ----------------
const W = 1920, H = 1080

function homeScene() {
  seed = 11
  const hz = 610, vx = 960
  return svg(W, H, `
    ${sky(W, H, hz)}
    ${stars(W, H, 260, hz - 120)}
    ${mountains(W, hz - 10, 120, '#0A1230', 1, 80)}
    ${skyline(W, hz + 2, '#070C1E', 30, 170)}
    <rect x="0" y="${hz}" width="${W}" height="${H - hz}" fill="#03050C"/>
    ${road(W, H, vx, hz)}
    ${lightTrails(W, H, vx, hz)}
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>
    <linearGradient id="topfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.ink}" stop-opacity="0.85"/><stop offset="0.35" stop-color="${C.ink}" stop-opacity="0"/></linearGradient>
    <rect width="${W}" height="${H}" fill="url(#topfade)"/>
    ${grain(W, H)}`)
}

function aboutScene() {
  seed = 23
  const hz = 640
  // Gün doğumunda kıvrımlı dağ yolu
  return svg(W, H, `
    <defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="${hz}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#060A1C"/><stop offset="0.6" stop-color="#14286B"/><stop offset="1" stop-color="#3A8DFF"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="#050814"/>
    <rect width="${W}" height="${hz}" fill="url(#dawn)"/>
    <circle cx="1240" cy="${hz - 10}" r="120" fill="${C.ice}" opacity="0.9" filter="url(#blur30)"/>
    <ellipse cx="1240" cy="${hz}" rx="900" ry="200" fill="${C.cyan}" opacity="0.35" filter="url(#blur80)"/>
    ${stars(W, H, 120, 260)}
    ${mountains(W, hz - 40, 260, '#1A2E6E', 0.9, 120)}
    ${mountains(W, hz + 10, 200, '#0E1A45', 1, 90)}
    ${mountains(W, hz + 80, 160, '#081028', 1, 70)}
    <path d="M-50 1080 C 400 960, 300 860, 760 820 S 1300 760, 1240 ${hz + 40}" fill="none" stroke="${C.ice}" stroke-width="3" opacity="0.9"/>
    <path d="M-50 1080 C 400 960, 300 860, 760 820 S 1300 760, 1240 ${hz + 40}" fill="none" stroke="${C.cyan}" stroke-width="10" opacity="0.35" filter="url(#blur10)"/>
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>
    ${grain(W, H)}`)
}

function contactScene() {
  seed = 31
  // Bağlantı ağı: kontur çizgileri + parlayan düğümler
  let lines = ''
  for (let i = 0; i < 28; i++) {
    const y = 120 + i * 34
    let d = `M-20 ${y}`
    for (let x = 0; x <= W + 80; x += 80) d += ` Q${x + 40} ${(y + Math.sin((x + i * 60) / 260) * 40 + R(-6, 6)).toFixed(1)} ${x + 80} ${(y + Math.sin((x + 80 + i * 60) / 260) * 40).toFixed(1)}`
    lines += `<path d="${d}" fill="none" stroke="${i % 5 === 0 ? C.cyan : C.brand}" stroke-opacity="${i % 5 === 0 ? 0.35 : 0.14}" stroke-width="${i % 5 === 0 ? 1.6 : 1}"/>`
  }
  const nodes = Array.from({ length: 16 }, () => [R(150, W - 150), R(180, H - 180)])
  let links = '', dots = ''
  nodes.forEach(([x, y], i) => {
    const [x2, y2] = nodes[(i + 3) % nodes.length]
    links += `<path d="M${x} ${y} Q${(x + x2) / 2} ${Math.min(y, y2) - 120} ${x2} ${y2}" fill="none" stroke="${C.cyan}" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="4 8"/>`
    dots += `<circle cx="${x}" cy="${y}" r="22" fill="${C.brand}" opacity="0.35" filter="url(#blur10)"/><circle cx="${x}" cy="${y}" r="5" fill="${C.ice}"/>`
  })
  return svg(W, H, `
    <rect width="${W}" height="${H}" fill="${C.ink}"/>
    <ellipse cx="1500" cy="300" rx="700" ry="420" fill="${C.brand}" opacity="0.4" filter="url(#blur80)"/>
    <ellipse cx="300" cy="900" rx="600" ry="300" fill="${C.cyan}" opacity="0.18" filter="url(#blur80)"/>
    ${lines}${links}${dots}
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>
    ${grain(W, H)}`)
}

function faqScene() {
  seed = 41
  let grid = ''
  for (let x = 30; x < W; x += 48) for (let y = 30; y < H; y += 48) grid += `<circle cx="${x}" cy="${y}" r="1.4" fill="${C.ice}" opacity="${R(0.08, 0.3).toFixed(2)}"/>`
  const orbs = [[420, 300, 360, C.brand, 0.55], [1500, 260, 300, C.cyan, 0.35], [1200, 860, 420, '#6C3BFF', 0.35], [200, 900, 280, C.cyan, 0.2]]
    .map(([x, y, r, c, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}" filter="url(#blur80)"/>`).join('')
  let rings = ''
  for (let r = 120; r < 900; r += 70) rings += `<circle cx="1480" cy="540" r="${r}" fill="none" stroke="${C.cyan}" stroke-opacity="${(0.22 - r / 6000).toFixed(3)}" stroke-width="1.2"/>`
  return svg(W, H, `<rect width="${W}" height="${H}" fill="${C.ink}"/>${orbs}${grid}${rings}
    <text x="1480" y="610" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="220" fill="${C.ice}" opacity="0.08">?</text>
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>${grain(W, H)}`)
}

function franchiseScene() {
  seed = 53
  // Kuşbakışı şehir ızgarası ve rotalar
  let blocks = ''
  for (let x = -40; x < W + 40; x += 120) for (let y = -40; y < H + 40; y += 100) {
    const bw = R(70, 100), bh = R(50, 80)
    blocks += `<rect x="${x + R(0, 10)}" y="${y + R(0, 10)}" width="${bw}" height="${bh}" rx="6" fill="#0C1430" stroke="${C.brand}" stroke-opacity="${R(0.05, 0.25).toFixed(2)}"/>`
  }
  const route = `M80 980 L80 760 L320 760 L320 560 L680 560 L680 360 L1040 360 L1040 460 L1400 460 L1400 160 L1840 160`
  const pins = [[80, 980], [320, 560], [680, 360], [1040, 460], [1400, 160], [1840, 160]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="40" fill="${C.cyan}" opacity="0.35" filter="url(#blur10)"/><circle cx="${x}" cy="${y}" r="12" fill="${C.brand}" stroke="${C.ice}" stroke-width="4"/>`).join('')
  return svg(W, H, `<rect width="${W}" height="${H}" fill="#060A18"/>${blocks}
    <path d="${route}" fill="none" stroke="${C.cyan}" stroke-width="16" opacity="0.35" filter="url(#blur10)"/>
    <path d="${route}" fill="none" stroke="${C.cyan}" stroke-width="4" stroke-linejoin="round"/>
    ${pins}
    <ellipse cx="960" cy="540" rx="900" ry="500" fill="${C.brand}" opacity="0.18" filter="url(#blur80)"/>
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>${grain(W, H)}`)
}

function locationsScene() {
  seed = 67
  // Stilize küre: enlem/boylam çizgileri, pinler ve uçuş yayları
  const cx = 1320, cy = 620, r = 520
  let geo = ''
  for (let i = -4; i <= 4; i++) { const ry = r * Math.cos((i * 18 * Math.PI) / 180); geo += `<ellipse cx="${cx}" cy="${cy + r * Math.sin((i * 18 * Math.PI) / 180)}" rx="${ry}" ry="${ry * 0.18}" fill="none" stroke="${C.brand}" stroke-opacity="0.35"/>` }
  for (let i = 0; i < 12; i++) geo += `<ellipse cx="${cx}" cy="${cy}" rx="${Math.abs(r * Math.cos((i * 15 * Math.PI) / 180))}" ry="${r}" fill="none" stroke="${C.brand}" stroke-opacity="0.25"/>`
  let dots = ''
  for (let i = 0; i < 900; i++) {
    const a = R(0, Math.PI * 2), d = Math.sqrt(rnd()) * r
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d
    if (Math.sin(x / 90) + Math.cos(y / 70) > 0.4) dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="${C.ice}" opacity="0.45"/>`
  }
  const pts = Array.from({ length: 9 }, () => { const a = R(0, Math.PI * 2), d = R(0.2, 0.85) * r; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d] })
  let arcs = '', pins = ''
  pts.forEach(([x, y], i) => {
    const [x2, y2] = pts[(i + 2) % pts.length]
    arcs += `<path d="M${x} ${y} Q${(x + x2) / 2} ${Math.min(y, y2) - 200} ${x2} ${y2}" fill="none" stroke="${C.cyan}" stroke-width="2" opacity="0.7"/>`
    pins += `<circle cx="${x}" cy="${y}" r="26" fill="${C.cyan}" opacity="0.4" filter="url(#blur10)"/><circle cx="${x}" cy="${y}" r="7" fill="${C.white}"/>`
  })
  return svg(W, H, `<rect width="${W}" height="${H}" fill="${C.ink}"/>
    ${stars(W, H, 200, H)}
    <circle cx="${cx}" cy="${cy}" r="${r + 60}" fill="${C.brand}" opacity="0.35" filter="url(#blur80)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#081030"/>
    ${geo}${dots}${arcs}${pins}
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>${grain(W, H)}`)
}

function classCar(tint, glow, id) {
  const w = 800, h = 480
  return svg(w, h, `
    <defs><radialGradient id="st-${id}" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#16224A"/><stop offset="1" stop-color="#070B17"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#st-${id})"/>
    <ellipse cx="400" cy="380" rx="360" ry="40" fill="${glow}" opacity="0.35" filter="url(#blur30)"/>
    ${car({ x: 30, y: 400, scale: 0.8, id, tint, glow })}
    ${grain(w, h)}`)
}

function studioCarScene() {
  seed = 79
  const w = 1200, h = 900
  return svg(w, h, `
    <defs><radialGradient id="studio" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#1B2C66"/><stop offset="0.6" stop-color="#0A1020"/><stop offset="1" stop-color="#03050B"/></radialGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0D1530"/><stop offset="1" stop-color="#02040A"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#studio)"/>
    <rect y="600" width="${w}" height="300" fill="url(#floor)"/>
    <ellipse cx="600" cy="600" rx="560" ry="40" fill="${C.brand}" opacity="0.35" filter="url(#blur30)"/>
    <rect x="200" y="40" width="800" height="18" rx="9" fill="${C.ice}" opacity="0.8" filter="url(#blur4)"/>
    <rect x="160" y="30" width="880" height="60" rx="30" fill="${C.cyan}" opacity="0.25" filter="url(#blur30)"/>
    ${car({ x: 140, y: 640, scale: 1.0, id: 'studio' })}
    ${grain(w, h)}`)
}

async function write(name, svgStr, w, h, { mobile } = {}) {
  const buf = Buffer.from(svgStr)
  await sharp(buf, { density: 96 }).resize(w, h).webp({ quality: 84 }).toFile(path.join(OUT, name))
  if (mobile) {
    // Mobil: ortadan dikey kırpma
    const big = await sharp(buf, { density: 96 }).resize(1920, 1080).png().toBuffer()
    const cropW = 620, left = Math.round(mobile.focusX - cropW / 2)
    await sharp(big).extract({ left: Math.max(0, Math.min(1920 - cropW, left)), top: 0, width: cropW, height: 1080 })
      .resize(768, 1338).webp({ quality: 82 }).toFile(path.join(OUT, mobile.name))
  }
  console.log('✓', name, mobile ? `+ ${mobile.name}` : '')
}

;(async () => {
  await write('home-hero-desktop-v2.webp', homeScene(), 1920, 1080, { mobile: { name: 'home-hero-mobile-v2.webp', focusX: 960 } })
  await write('about-hero-desktop-new.webp', aboutScene(), 1920, 1080, { mobile: { name: 'about-hero-mobile-new.webp', focusX: 1100 } })
  await write('contact-hero-desktop-new.webp', contactScene(), 1920, 1080, { mobile: { name: 'contact-hero-mobile-new.webp', focusX: 960 } })
  await write('faq-hero-desktop-new.webp', faqScene(), 1920, 1080, { mobile: { name: 'faq-hero-mobile-new.webp', focusX: 1300 } })
  await write('franchise-hero-desktop-new.webp', franchiseScene(), 1920, 1080, { mobile: { name: 'franchise-hero-mobile-new.webp', focusX: 900 } })
  await write('locations-hero-desktop-new.webp', locationsScene(), 1920, 1080, { mobile: { name: 'locations-hero-mobile-new.webp', focusX: 1320 } })
  const classes = { economy: ['#2EC4B6', C.cyan], compact: ['#5E80FF', C.brand], sedan: ['#8A94B8', C.ice], suv: ['#3FBF7F', '#3FBF7F'], premium: ['#C9A45C', C.amber], van: ['#9B7BFF', '#9B7BFF'] }
  for (const [name, [tint, glow]] of Object.entries(classes)) {
    await sharp(Buffer.from(classCar(tint, glow, name))).resize(800, 480).webp({ quality: 84 }).toFile(path.join(OUT, 'mock-cars', name + '.webp'))
  }
  console.log('✓ mock-cars/*.webp')
  const studio = studioCarScene()
  await write('about-hero-car.webp', studio, 1200, 900)
  await sharp(Buffer.from(studio)).resize(1200, 900).jpeg({ quality: 86 }).toFile(path.join(OUT, 'about-hero-car.jpg'))
  console.log('✓ about-hero-car.jpg')
})()
