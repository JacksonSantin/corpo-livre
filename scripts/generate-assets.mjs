// Gera os ícones, imagens de splash e assets do app (web + Android) a partir de um SVG.
// Uso: npm run assets
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = (...parts) => resolve(root, ...parts);
const INK = '#14101c';
const ACCENT = '#FF6B3D';
const JOINT_LIGHT = '#FFE1CF';

/**
 * Humanoid em posição de flexão / prancha alta, no mesmo estilo do app.
 * Coordenadas em um grid 1024×1024.
 */
function humanoid({ figure, joint, backOpacity = 0.42 }) {
  return `
  <g fill="none" stroke="${figure}" stroke-linecap="round" stroke-linejoin="round">
    <!-- braço de trás -->
    <polyline points="684,522 684,646 684,784" stroke-width="52" opacity="${backOpacity}" />
    <!-- perna de trás -->
    <polyline points="452,632 310,744 184,826 146,840" stroke-width="64" opacity="${backOpacity}" />
    <!-- tronco -->
    <line x1="704" y1="512" x2="448" y2="606" stroke-width="112" />
    <!-- pescoço -->
    <line x1="704" y1="512" x2="770" y2="462" stroke-width="64" />
    <!-- perna da frente -->
    <polyline points="446,606 298,708 172,790 136,804" stroke-width="72" />
    <!-- braço da frente -->
    <polyline points="712,522 748,646 748,782" stroke-width="58" />
  </g>
  <!-- cabeça -->
  <circle cx="802" cy="414" r="60" fill="${figure}" />
  <!-- articulações -->
  <g fill="${joint}">
    <circle cx="742" cy="640" r="18" />
    <circle cx="302" cy="710" r="19" />
    <circle cx="452" cy="606" r="20" />
    <circle cx="704" cy="512" r="20" />
  </g>
  <!-- mãos e pés -->
  <g fill="${figure}">
    <circle cx="748" cy="786" r="30" />
    <circle cx="138" cy="806" r="30" />
  </g>`;
}

/** Marca completa (quadrado em gradiente brasa com borda arredondada), usada em favicon / ícone web. */
function iconSvg({ rounded = true, bleed = false, glyphScale = 0.86 } = {}) {
  const bg = rounded && !bleed
    ? `<rect x="24" y="24" width="976" height="976" rx="224" fill="url(#bg)" />`
    : `<rect x="0" y="0" width="1024" height="1024" fill="url(#bg)" />`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FF9A52" />
      <stop offset="0.5" stop-color="${ACCENT}" />
      <stop offset="1" stop-color="#FF4566" />
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.42" r="0.55">
      <stop offset="0" stop-color="#FFD9B8" stop-opacity="0.65" />
      <stop offset="1" stop-color="#FFD9B8" stop-opacity="0" />
    </radialGradient>
  </defs>
  ${bg}
  <circle cx="512" cy="470" r="400" fill="url(#halo)" />
  <g transform="translate(512 512) scale(${glyphScale}) translate(-512 -512)">
    ${humanoid({ figure: INK, joint: JOINT_LIGHT })}
  </g>
</svg>`;
}

/** Somente o boneco, em brasa, para splash / apresentação. */
function glyphOnDark(size = 1024) {
  return `<g transform="translate(${size / 2} ${size / 2}) scale(${(size / 1024) * 1.05}) translate(-512 -512)">
    ${humanoid({ figure: ACCENT, joint: JOINT_LIGHT })}
  </g>`;
}

function splashSvg({ size = 2732, wide = false }) {
  const cx = size / 2;
  const cy = size * (wide ? 0.44 : 0.42);
  const titleSize = size * 0.062;
  const subSize = size * 0.022;
  const glyphScale = (size * 0.5) / 1024;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <defs>
    <radialGradient id="g" cx="0.5" cy="0.38" r="0.6">
      <stop offset="0" stop-color="#FF6B3D" stop-opacity="0.22" />
      <stop offset="0.55" stop-color="#FF6B3D" stop-opacity="0.05" />
      <stop offset="1" stop-color="#09090f" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="aurora1" cx="1" cy="0" r="0.75">
      <stop offset="0" stop-color="#FF6236" stop-opacity="0.28" />
      <stop offset="1" stop-color="#FF6236" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="aurora2" cx="0" cy="0.62" r="0.7">
      <stop offset="0" stop-color="#6C5CFF" stop-opacity="0.3" />
      <stop offset="1" stop-color="#6C5CFF" stop-opacity="0" />
    </radialGradient>
    <pattern id="dots" width="64" height="64" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="2" fill="#ffffff" fill-opacity="0.05" />
    </pattern>
    <radialGradient id="fade" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.35" stop-color="#fff" />
      <stop offset="1" stop-color="#fff" stop-opacity="0" />
    </radialGradient>
    <mask id="m"><rect width="${size}" height="${size}" fill="url(#fade)" /></mask>
  </defs>
  <rect width="${size}" height="${size}" fill="#09090f" />
  <rect width="${size}" height="${size}" fill="url(#aurora1)" />
  <rect width="${size}" height="${size}" fill="url(#aurora2)" />
  <rect width="${size}" height="${size}" fill="url(#dots)" mask="url(#m)" />
  <rect width="${size}" height="${size}" fill="url(#g)" />
  <g transform="translate(${cx} ${cy}) scale(${glyphScale}) translate(-512 -512)">
    ${humanoid({ figure: ACCENT, joint: JOINT_LIGHT })}
  </g>
  <text x="${cx}" y="${cy + size * 0.265}" text-anchor="middle" fill="#F6F5FB"
    font-family="Ubuntu Sans, Ubuntu, DejaVu Sans, sans-serif" font-weight="800"
    font-size="${titleSize}" letter-spacing="${-titleSize * 0.035}">Corpo Livre</text>
  <text x="${cx}" y="${cy + size * 0.315}" text-anchor="middle" fill="#9D9AB6"
    font-family="Ubuntu Sans, Ubuntu, DejaVu Sans, sans-serif" font-weight="500"
    font-size="${subSize}" letter-spacing="${subSize * 0.06}">SEU TREINO SÓ COM O PESO DO CORPO</text>
</svg>`;
}

const svgToPng = (svg, file, size) =>
  sharp(Buffer.from(svg), { density: 192 })
    .resize(size, size, { fit: 'cover' })
    .png({ compressionLevel: 9 })
    .toFile(out(file));

const transparent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <g transform="translate(512 512) scale(0.68) translate(-512 -512)">
    ${humanoid({ figure: INK, joint: JOINT_LIGHT, backOpacity: 0.55 })}
  </g>
</svg>`;

const bgOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FF9A52" />
      <stop offset="0.5" stop-color="${ACCENT}" />
      <stop offset="1" stop-color="#FF4566" />
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.42" r="0.55">
      <stop offset="0" stop-color="#FFD9B8" stop-opacity="0.6" />
      <stop offset="1" stop-color="#FFD9B8" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)" />
  <circle cx="512" cy="470" r="420" fill="url(#halo)" />
</svg>`;

async function main() {
  await mkdir(out('public/icons'), { recursive: true });
  await mkdir(out('assets'), { recursive: true });

  // Web / PWA.
  const icon = iconSvg({ rounded: true });
  await writeFile(out('public/favicon.svg'), icon);
  await writeFile(out('public/icon.svg'), iconSvg({ bleed: true }));
  await svgToPng(iconSvg({ bleed: true }), 'public/icons/icon-192.png', 192);
  await svgToPng(iconSvg({ bleed: true }), 'public/icons/icon-512.png', 512);
  await svgToPng(iconSvg({ bleed: true, glyphScale: 0.64 }), 'public/icons/icon-maskable-512.png', 512);
  await svgToPng(iconSvg({ bleed: true }), 'public/icons/apple-touch-icon.png', 180);

  // Fontes para @capacitor/assets (Android).
  await svgToPng(iconSvg({ bleed: true }), 'assets/icon-only.png', 1024);
  await svgToPng(transparent, 'assets/icon-foreground.png', 1024);
  await svgToPng(bgOnly, 'assets/icon-background.png', 1024);
  // Splash retrato e paisagem (o Capacitor recorta a partir de um quadrado grande).
  await svgToPng(splashSvg({ size: 2732 }), 'assets/splash.png', 2732);
  await svgToPng(splashSvg({ size: 2732 }), 'assets/splash-dark.png', 2732);

  // Ícone monocromático branco para as notificações locais do Android.
  const resDir = out('android/app/src/main/res');
  if (existsSync(resDir)) {
    const notif = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
      <g transform="translate(512 512) scale(0.84) translate(-512 -512)">
        ${humanoid({ figure: '#FFFFFF', joint: '#FFFFFF' })}
      </g>
    </svg>`;
    const densities = {
      'drawable-mdpi': 24,
      'drawable-hdpi': 36,
      'drawable-xhdpi': 48,
      'drawable-xxhdpi': 72,
      'drawable-xxxhdpi': 96,
    };
    for (const [folder, size] of Object.entries(densities)) {
      await mkdir(out('android/app/src/main/res', folder), { recursive: true });
      await svgToPng(notif, `android/app/src/main/res/${folder}/ic_stat_icon.png`, size);
    }
  }

  console.log('Assets gerados em public/, assets/ e (se existir) android/.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
