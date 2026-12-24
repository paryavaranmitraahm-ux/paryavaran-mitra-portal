function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const SAMPLE_THUMBNAIL_RIVERFRONT = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#DCEFE3"/>
      <stop offset="62%" stop-color="#F6F2E8"/>
      <stop offset="100%" stop-color="#EDE3CE"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E6B52"/>
      <stop offset="100%" stop-color="#14532D"/>
    </linearGradient>
  </defs>
  <rect width="640" height="420" fill="url(#sky)"/>
  <circle cx="510" cy="88" r="44" fill="#F59E0B" fill-opacity="0.28"/>
  <circle cx="510" cy="88" r="24" fill="#D97706" fill-opacity="0.45"/>
  <path d="M0 245 Q160 220 320 245 T640 238 L640 420 L0 420 Z" fill="url(#water)"/>
  <path d="M0 300 Q190 278 380 302 T640 296 L640 420 L0 420 Z" fill="#F3EFE6"/>
  <path d="M0 310 Q190 288 380 312 T640 306 L640 420 L0 420 Z" fill="#E6DFD1"/>
  <!-- Stylized trees along promenade -->
  <g fill="#166534">
    <rect x="86" y="218" width="10" height="65" rx="3" fill="#5C4033"/>
    <circle cx="91" cy="200" r="36"/>
    <circle cx="64" cy="212" r="24" fill="#15803D"/>
    <circle cx="118" cy="214" r="26" fill="#22C55E" fill-opacity="0.78"/>
    <rect x="536" y="220" width="10" height="64" rx="3" fill="#5C4033"/>
    <circle cx="541" cy="202" r="34"/>
    <circle cx="516" cy="214" r="22" fill="#22C55E" fill-opacity="0.75"/>
  </g>
  <!-- Volunteer silhouettes -->
  <g fill="#14532D">
    <circle cx="240" cy="296" r="11"/>
    <path d="M225 344 L232 310 L248 310 L255 344 Z"/>
    <circle cx="290" cy="300" r="10"/>
    <path d="M276 346 L283 314 L297 314 L304 346 Z" fill="#166534"/>
    <rect x="330" y="324" width="24" height="28" rx="4" fill="#D97706"/>
  </g>
  <rect x="24" y="24" width="276" height="36" rx="10" fill="#14532D" fill-opacity="0.88"/>
  <text x="40" y="47" font-family="sans-serif" font-size="14" font-weight="600" fill="#FAF8F5">Field Photo · Sabarmati Riverfront</text>
</svg>
`);

export const SAMPLE_THUMBNAIL_TREE_LABEL = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420">
  <defs>
    <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E7F5EC"/>
      <stop offset="100%" stop-color="#F5EFE3"/>
    </linearGradient>
  </defs>
  <rect width="640" height="420" fill="url(#bg2)"/>
  <ellipse cx="320" cy="355" rx="220" ry="30" fill="#14532D" fill-opacity="0.12"/>
  <!-- Mature native tree trunk & canopy -->
  <path d="M292 360 C298 280, 294 210, 286 155 L344 155 C336 210, 336 280, 344 360 Z" fill="#6D4C41"/>
  <circle cx="315" cy="128" r="92" fill="#14532D"/>
  <circle cx="242" cy="152" r="64" fill="#166534"/>
  <circle cx="394" cy="150" r="66" fill="#15803D"/>
  <circle cx="320" cy="86" r="56" fill="#22C55E" fill-opacity="0.72"/>
  <!-- Bamboo biodiversity tag hanging on trunk -->
  <rect x="274" y="236" width="96" height="54" rx="6" fill="#FAF8F5" stroke="#D97706" stroke-width="3"/>
  <text x="286" y="258" font-family="sans-serif" font-size="12" font-weight="700" fill="#14532D">Azadirachta</text>
  <text x="286" y="276" font-family="sans-serif" font-size="11" fill="#55675D">Neem · #14</text>
  <rect x="24" y="24" width="262" height="36" rx="10" fill="#14532D" fill-opacity="0.88"/>
  <text x="40" y="47" font-family="sans-serif" font-size="14" font-weight="600" fill="#FAF8F5">Field Photo · Campus Tree Survey</text>
</svg>
`);

export const SAMPLE_THUMBNAIL_NURSERY = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420">
  <rect width="640" height="420" fill="#F3EFE6"/>
  <rect x="0" y="260" width="640" height="160" fill="#E3D7C3"/>
  <!-- Sapling pots row -->
  <g>
    <rect x="90" y="250" width="76" height="64" rx="8" fill="#B45309"/>
    <path d="M128 250 V184 M128 212 C102 198, 96 178, 128 166 C160 178, 154 198, 128 212 Z" stroke="#14532D" stroke-width="5" fill="#22C55E"/>
    <rect x="282" y="250" width="76" height="64" rx="8" fill="#B45309"/>
    <path d="M320 250 V168 M320 206 C288 188, 282 160, 320 144 C358 160, 352 188, 320 206 Z" stroke="#14532D" stroke-width="5" fill="#166534"/>
    <rect x="474" y="250" width="76" height="64" rx="8" fill="#B45309"/>
    <path d="M512 250 V192 M512 218 C488 206, 484 186, 512 174 C540 186, 536 206, 512 218 Z" stroke="#14532D" stroke-width="5" fill="#22C55E"/>
  </g>
  <rect x="24" y="24" width="248" height="36" rx="10" fill="#14532D" fill-opacity="0.88"/>
  <text x="40" y="47" font-family="sans-serif" font-size="14" font-weight="600" fill="#FAF8F5">Field Photo · Nursery Drive</text>
</svg>
`);
