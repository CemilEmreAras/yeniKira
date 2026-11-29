/*
 * HW Rental — sample "supplier style" car photos for mock mode.
 * Side-profile studio renders on a transparent background (like real rental supplier photos),
 * one distinct body shape per class. Output: public/images/mock-cars/photo/<name>.webp
 * Run: node scripts/fleet-photos.cjs
 */
const path = require('path')
const fs = require('fs')
const sharp = require('sharp')

const OUT = path.join(__dirname, '..', 'public', 'images', 'mock-cars', 'photo')
fs.mkdirSync(OUT, { recursive: true })

// Body outlines (side view, car faces right, ground y = 0, up is negative).
// wheels: [rearX, frontX], r = tyre radius, glass = greenhouse polygon, bodyTop = y of beltline
const SHAPES = {
  sedan: {
    w: 960, r: 62, wheels: [190, 760],
    body: 'M24 -40 L20 -98 Q24 -118 70 -124 L250 -140 Q320 -214 430 -222 L560 -222 Q650 -214 712 -150 L880 -134 Q930 -126 940 -98 L944 -52 Q942 -36 920 -34 L836 -34 A80 80 0 0 0 684 -34 L266 -34 A80 80 0 0 0 114 -34 Z',
    glass: 'M276 -142 Q336 -204 432 -208 L555 -208 Q630 -202 690 -150 Z', pillar: [462, 586],
    belt: -132, door: [[380, -136, 380, -40], [560, -144, 566, -40]],
  },
  hatch: {
    w: 860, r: 60, wheels: [170, 680],
    body: 'M26 -40 L22 -120 Q26 -150 60 -176 Q120 -226 360 -232 L470 -230 Q560 -224 640 -152 L792 -132 Q838 -124 846 -96 L848 -52 Q846 -36 826 -34 L752 -34 A78 78 0 0 0 608 -34 L242 -34 A78 78 0 0 0 98 -34 Z',
    glass: 'M84 -150 Q128 -212 360 -218 L466 -216 Q540 -210 616 -152 Z', pillar: [330, 470],
    belt: -138, door: [[330, -140, 334, -40]],
  },
  suv: {
    w: 960, r: 70, wheels: [196, 764],
    body: 'M24 -50 L18 -168 Q22 -236 80 -252 Q170 -268 520 -272 L590 -270 Q660 -264 730 -186 L880 -168 Q930 -160 940 -126 L944 -64 Q942 -44 920 -42 L846 -42 A88 88 0 0 0 682 -42 L278 -42 A88 88 0 0 0 114 -42 Z',
    glass: 'M60 -176 Q70 -244 140 -250 Q260 -258 520 -258 L586 -256 Q648 -250 708 -186 Z', pillar: [300, 500],
    belt: -170, door: [[300, -174, 302, -48], [500, -176, 506, -48]], rails: true, cladding: true,
  },
  van: {
    w: 1000, r: 66, wheels: [200, 816],
    body: 'M22 -46 L20 -280 Q22 -300 48 -302 L720 -304 Q770 -302 812 -250 L888 -170 Q960 -158 974 -120 L978 -60 Q976 -42 952 -40 L894 -40 A84 84 0 0 0 738 -40 L278 -40 A84 84 0 0 0 122 -40 Z',
    glass: 'M60 -270 L60 -186 L776 -184 Q760 -226 720 -270 Z', pillar: [250, 470, 640],
    belt: -178, door: [[460, -296, 460, -44], [640, -296, 642, -44]],
  },
  premium: {
    w: 1020, r: 64, wheels: [204, 812],
    body: 'M22 -40 L18 -96 Q22 -114 72 -122 L268 -136 Q348 -208 470 -214 L600 -212 Q690 -204 756 -146 L940 -128 Q990 -120 1000 -94 L1004 -50 Q1002 -36 980 -34 L890 -34 A82 82 0 0 0 734 -34 L282 -34 A82 82 0 0 0 126 -34 Z',
    glass: 'M292 -138 Q360 -198 472 -202 L596 -200 Q672 -194 734 -146 Z', pillar: [500, 630],
    belt: -130, door: [[400, -132, 400, -40], [600, -140, 606, -40]],
  },
}

const CARS = {
  economy: { shape: 'sedan', paint: ['#F4F5F7', '#D9DCE2', '#9AA1AD'] },   // white
  compact: { shape: 'hatch', paint: ['#7DA2FF', '#2F5BFF', '#16308F'] },   // brand blue
  sedan:   { shape: 'sedan', paint: ['#D7DBE2', '#9EA6B3', '#5B6371'] },   // silver
  suv:     { shape: 'suv',   paint: ['#8A8F98', '#4A4F58', '#23262C'] },   // graphite
  premium: { shape: 'premium', paint: ['#3A4152', '#151922', '#07090D'] }, // black
  van:     { shape: 'van',   paint: ['#F1F2F4', '#D3D7DE', '#9097A3'] },   // white
}

function wheel(cx, r, id) {
  const spokes = Array.from({ length: 5 }, (_, i) => `<path d="M0 ${-r * 0.16} L${r * 0.11} ${-r * 0.6} L${-r * 0.11} ${-r * 0.6} Z" fill="url(#rimS-${id})" transform="rotate(${i * 72})"/>`).join('')
  return `<g transform="translate(${cx} ${-r})">
    <circle r="${r}" fill="#17191E"/>
    <circle r="${r * 0.96}" fill="none" stroke="#2A2D34" stroke-width="${r * 0.05}"/>
    <circle r="${r * 0.66}" fill="url(#rim-${id})"/>
    <circle r="${r * 0.62}" fill="none" stroke="#8D939C" stroke-width="1.2"/>
    ${spokes}
    <circle r="${r * 0.18}" fill="#C9CED6" stroke="#7B818B" stroke-width="1.5"/>
    <circle r="${r * 0.06}" fill="#5D636D"/>
  </g>`
}

function render(name) {
  const { shape, paint } = CARS[name]
  const s = SHAPES[shape]
  const id = name
  const W = s.w + 80, H = 360
  const doors = s.door.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${paint[2]}" stroke-opacity="0.55" stroke-width="2"/>`).join('')
  const pillars = s.pillar.map((x) => `<rect x="${x - 7}" y="-280" width="14" height="300" fill="${paint[2]}"/>`).join('')
  const handleY = s.belt + 22
  const handles = s.door.map(([x1]) => `<rect x="${x1 + 30}" y="${handleY}" width="34" height="6" rx="3" fill="${paint[2]}" opacity="0.7"/>`).join('')
  const [rx, fx] = s.wheels
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="-40 ${-H + 30} ${W} ${H}">
  <defs>
    <linearGradient id="paint-${id}" x1="0" y1="-300" x2="0" y2="-30" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${paint[0]}"/><stop offset="0.45" stop-color="${paint[1]}"/><stop offset="1" stop-color="${paint[2]}"/>
    </linearGradient>
    <linearGradient id="glass-${id}" x1="0" y1="-300" x2="0" y2="-130" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#3B4656"/><stop offset="0.6" stop-color="#1C232E"/><stop offset="1" stop-color="#11161E"/>
    </linearGradient>
    <linearGradient id="sheen-${id}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="rim-${id}"><stop offset="0" stop-color="#E6E9EE"/><stop offset="0.75" stop-color="#AEB4BD"/><stop offset="1" stop-color="#6E747E"/></radialGradient>
    <linearGradient id="rimS-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1F3F6"/><stop offset="1" stop-color="#A3A9B2"/></linearGradient>
    <clipPath id="clip-${id}"><path d="${s.body}"/></clipPath>
    <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  <ellipse cx="${s.w / 2}" cy="2" rx="${s.w * 0.5}" ry="14" fill="#000" opacity="0.28" filter="url(#soft)"/>
  <ellipse cx="${rx}" cy="0" rx="${s.r * 1.1}" ry="6" fill="#000" opacity="0.35" filter="url(#soft)"/>
  <ellipse cx="${fx}" cy="0" rx="${s.r * 1.1}" ry="6" fill="#000" opacity="0.35" filter="url(#soft)"/>
  <g>
    <path d="${s.body}" fill="url(#paint-${id})"/>
    <g clip-path="url(#clip-${id})">
      <path d="${s.glass}" fill="url(#glass-${id})"/>
      ${pillars}
      <path d="${s.glass}" fill="none" stroke="${paint[2]}" stroke-width="5"/>
      <path d="M${s.w * 0.25} -260 L${s.w * 0.36} -260 L${s.w * 0.3} -120 L${s.w * 0.19} -120 Z" fill="#fff" opacity="0.09"/>
      <rect x="0" y="${s.belt + 6}" width="${s.w}" height="16" fill="url(#sheen-${id})" opacity="0.8"/>
      <rect x="0" y="${s.belt - 2}" width="${s.w}" height="3" fill="${paint[2]}" opacity="0.35"/>
      ${s.cladding ? `<rect x="0" y="-74" width="${s.w}" height="40" fill="#2A2D33" opacity="0.9"/>` : `<rect x="0" y="-70" width="${s.w}" height="10" fill="#000" opacity="0.06"/>`}
      ${doors}${handles}
      <rect x="0" y="-48" width="${s.w}" height="16" fill="#0E1014" opacity="0.55"/>
    </g>
    ${s.rails ? `<rect x="120" y="${-282}" width="${s.w * 0.52}" height="8" rx="4" fill="#2A2D33"/>` : ''}
    <path d="M${s.w - 40} ${s.belt + 18} l30 3 l-2 14 l-32 -4 Z" fill="#F7F3E8" opacity="0.95"/>
    <path d="M${s.w - 40} ${s.belt + 18} l30 3 l-2 14 l-32 -4 Z" fill="none" stroke="#6F7680" stroke-width="1.5"/>
    <path d="M28 ${s.belt + 14} l26 -3 l2 16 l-28 3 Z" fill="#C8102E" opacity="0.92"/>
    <path d="M${s.pillar[s.pillar.length - 1] + 40} ${s.belt - 4} q14 -18 34 -10 l-4 12 Z" fill="${paint[2]}"/>
    ${wheel(rx, s.r, id + 'r')}${wheel(fx, s.r, id + 'f')}
  </g>
</svg>`
}

;(async () => {
  for (const name of Object.keys(CARS)) {
    const svg = render(name)
    await sharp(Buffer.from(svg), { density: 144 }).resize(1200).webp({ quality: 88, alphaQuality: 100 }).toFile(path.join(OUT, `${name}.webp`))
    console.log('✓ mock-cars/photo/' + name + '.webp')
  }
})()
