// Cute SVG characters with 5 muscle-growth stages per character type
// Stage 0 = Lv1-3 (baby), Stage 4 = Lv13-15 (legendary)

function enc(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/* ================================================================
   QUOKKA (쿼카) - 귀여운 호주 marsupial, 항상 웃는 얼굴
   ================================================================ */
function quokkaStage(i: number): string {
  const bw = [15, 18, 21, 25, 28][i];
  const bh = [17, 20, 23, 26, 28][i];
  const aw = [4,  6,  9,  12, 14][i];
  const ah = [9,  11, 13, 15, 16][i];
  const ang = [5,  18, 38, 55, 68][i];
  const ay = [65, 63, 58, 53, 48][i];
  const lax = 50 - bw - aw;
  const rax = 50 + bw + aw;
  const bc = i === 4 ? "#C8902A" : "#D4A574";
  const dc = i === 4 ? "#8B6010" : "#B8804A";

  const glowEl = i === 4
    ? `<circle cx="50" cy="53" r="46" fill="none" stroke="#FFD700" stroke-width="2.5" opacity="0.8"/>
       <circle cx="50" cy="53" r="41" fill="none" stroke="#FFA500" stroke-width="1" opacity="0.4"/>`
    : i === 3
    ? `<circle cx="50" cy="53" r="44" fill="none" stroke="#FF8C00" stroke-width="1.5" opacity="0.5"/>`
    : "";

  const crownEl = i === 4 ? `<text x="50" y="13" text-anchor="middle" font-size="13">&#x1F451;</text>` : "";
  const fireEl  = i >= 3  ? `<text x="12" y="76" font-size="12">&#x1F525;</text><text x="70" y="76" font-size="12">&#x1F525;</text>` : "";
  const badgeEl = i === 4 ? `<text x="50" y="99" text-anchor="middle" font-size="6" fill="#FFD700" font-weight="bold">&#x26A1; LEGEND &#x26A1;</text>`
                 : i === 3 ? `<text x="50" y="99" text-anchor="middle" font-size="6.5" fill="${dc}">&#x1F3C6; CHAMPION</text>` : "";

  const bicepL = i >= 2
    ? `<ellipse cx="${lax + 3}" cy="${ay - 6}" rx="${aw + 3}" ry="${aw + 1}" fill="${bc}" transform="rotate(${-(ang + 15)},${lax + 3},${ay - 6})"/>`
    : "";
  const bicepR = i >= 2
    ? `<ellipse cx="${rax - 3}" cy="${ay - 6}" rx="${aw + 3}" ry="${aw + 1}" fill="${bc}" transform="rotate(${ang + 15},${rax - 3},${ay - 6})"/>`
    : "";

  return enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  ${glowEl}${crownEl}
  <ellipse cx="50" cy="70" rx="${bw}" ry="${bh}" fill="${bc}"/>
  <ellipse cx="33" cy="24" rx="7" ry="10" fill="${dc}"/>
  <ellipse cx="67" cy="24" rx="7" ry="10" fill="${dc}"/>
  <ellipse cx="33" cy="24" rx="4.5" ry="7" fill="#F0C0A8"/>
  <ellipse cx="67" cy="24" rx="4.5" ry="7" fill="#F0C0A8"/>
  <circle cx="50" cy="41" r="21" fill="${bc}"/>
  <circle cx="42" cy="38" r="4.5" fill="#111"/>
  <circle cx="58" cy="38" r="4.5" fill="#111"/>
  <circle cx="43.3" cy="36.5" r="1.9" fill="white"/>
  <circle cx="59.3" cy="36.5" r="1.9" fill="white"/>
  <ellipse cx="50" cy="46" rx="3" ry="2.2" fill="${dc}"/>
  <path d="M 43 50 Q 50 57 57 50" stroke="${dc}" stroke-width="2" fill="none" stroke-linecap="round"/>
  ${bicepL}${bicepR}
  <ellipse cx="${lax}" cy="${ay}" rx="${aw}" ry="${ah}" fill="${bc}" transform="rotate(${-ang},${lax},${ay})"/>
  <ellipse cx="${rax}" cy="${ay}" rx="${aw}" ry="${ah}" fill="${bc}" transform="rotate(${ang},${rax},${ay})"/>
  <ellipse cx="41" cy="86" rx="9" ry="7" fill="${dc}"/>
  <ellipse cx="59" cy="86" rx="9" ry="7" fill="${dc}"/>
  <ellipse cx="39" cy="92" rx="7" ry="4" fill="${bc}"/>
  <ellipse cx="61" cy="92" rx="7" ry="4" fill="${bc}"/>
  ${fireEl}${badgeEl}
</svg>`);
}

/* ================================================================
   CHICK (병아리 -> 불사조) - 알에서 피닉스까지
   ================================================================ */
function chickStage(i: number): string {
  const bw = [12, 15, 18, 22, 26][i];
  const bh = [14, 17, 20, 24, 27][i];
  const ww = [10, 14, 18, 23, 29][i];
  const wh = [6,  9,  13, 18, 23][i];
  const wa = [10, 20, 35, 50, 65][i];
  const wy = [65, 62, 58, 54, 48][i];
  const lwx = 50 - bw - ww / 2;
  const rwx = 50 + bw + ww / 2;

  const yc = "#FFD700";
  const oc = "#FFA500";
  const rc = "#FF5500";
  const bodyColor = i === 4 ? rc : i === 3 ? oc : yc;
  const wingColor = i === 4 ? "#FF3300" : i === 3 ? "#FF8C00" : yc;

  const glowEl = i === 4
    ? `<circle cx="50" cy="53" r="47" fill="none" stroke="#FF4500" stroke-width="3" opacity="0.9"/>
       <circle cx="50" cy="53" r="42" fill="none" stroke="#FFD700" stroke-width="1.5" opacity="0.5"/>`
    : i === 3
    ? `<circle cx="50" cy="53" r="44" fill="none" stroke="#FFA500" stroke-width="2" opacity="0.6"/>`
    : "";

  const crownEl = i === 4 ? `<text x="50" y="12" text-anchor="middle" font-size="14">&#x1F525;</text>` : "";
  const fireEl  = i >= 3  ? `<text x="10" y="78" font-size="14">&#x1F525;</text><text x="68" y="78" font-size="14">&#x1F525;</text>` : "";

  // Comb (볏) - grows with stage
  const combEl = i >= 1
    ? `<ellipse cx="50" cy="${27 - i * 2}" rx="${3 + i}" ry="${2 + i}" fill="#FF3333"/>`
    : "";
  // Wattle (육수)
  const wattleEl = i >= 2
    ? `<ellipse cx="50" cy="${50 + i}" rx="${2 + i * 0.5}" ry="${2 + i * 0.5}" fill="#FF3333"/>`
    : "";

  const badgeEl = i === 4
    ? `<text x="50" y="99" text-anchor="middle" font-size="6.5" fill="#FF4500" font-weight="bold">&#x1F525; PHOENIX &#x1F525;</text>`
    : i === 3
    ? `<text x="50" y="99" text-anchor="middle" font-size="7" fill="${oc}">&#x1F413; FIGHTER</text>`
    : "";

  return enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  ${glowEl}${crownEl}${combEl}
  <ellipse cx="50" cy="68" rx="${bw}" ry="${bh}" fill="${bodyColor}"/>
  <circle cx="50" cy="38" r="18" fill="${bodyColor}"/>
  <circle cx="43" cy="36" r="${3.5 + i * 0.2}" fill="#111"/>
  <circle cx="57" cy="36" r="${3.5 + i * 0.2}" fill="#111"/>
  <circle cx="44.2" cy="34.8" r="1.5" fill="white"/>
  <circle cx="58.2" cy="34.8" r="1.5" fill="white"/>
  <path d="M 46 43 L 50 49 L 54 43 Z" fill="#FF8C00"/>
  ${wattleEl}
  <ellipse cx="${lwx}" cy="${wy}" rx="${ww}" ry="${wh}" fill="${wingColor}" transform="rotate(${-wa},${lwx},${wy})"/>
  <ellipse cx="${rwx}" cy="${wy}" rx="${ww}" ry="${wh}" fill="${wingColor}" transform="rotate(${wa},${rwx},${wy})"/>
  <line x1="43" y1="84" x2="39" y2="93" stroke="#FFA500" stroke-width="${2.5 + i * 0.5}" stroke-linecap="round"/>
  <line x1="57" y1="84" x2="61" y2="93" stroke="#FFA500" stroke-width="${2.5 + i * 0.5}" stroke-linecap="round"/>
  <line x1="39" y1="93" x2="33" y2="93" stroke="#FFA500" stroke-width="2" stroke-linecap="round"/>
  <line x1="39" y1="93" x2="39" y2="97" stroke="#FFA500" stroke-width="2" stroke-linecap="round"/>
  <line x1="39" y1="93" x2="45" y2="93" stroke="#FFA500" stroke-width="2" stroke-linecap="round"/>
  <line x1="61" y1="93" x2="55" y2="93" stroke="#FFA500" stroke-width="2" stroke-linecap="round"/>
  <line x1="61" y1="93" x2="61" y2="97" stroke="#FFA500" stroke-width="2" stroke-linecap="round"/>
  <line x1="61" y1="93" x2="67" y2="93" stroke="#FFA500" stroke-width="2" stroke-linecap="round"/>
  ${fireEl}${badgeEl}
</svg>`);
}

/* ================================================================
   BULL (황소) - 송아지에서 전설의 황소로
   ================================================================ */
function bullStage(i: number): string {
  const bw = [17, 21, 25, 29, 33][i];
  const bh = [15, 18, 22, 26, 29][i];
  const hw = [5,  8,  12, 17, 22][i];  // horn width
  const hl = [8,  12, 17, 23, 28][i];  // horn length
  const legW = [4, 5, 7, 9, 11][i];

  const colors = ["#8B6914", "#7A5C12", "#6B4F0F", "#5C3D0A", "#3E2807"];
  const darks  = ["#5C4410", "#4A3408", "#3B2806", "#2C1E04", "#1A1002"];
  const horns  = ["#D4A030", "#C49020", "#B48010", "#A47000", "#FFD700"];
  const snouts = ["#A08030", "#907020", "#806010", "#704800", "#604000"];
  const bc = colors[i];
  const dc = darks[i];
  const hc = horns[i];

  const glowEl = i === 4
    ? `<circle cx="50" cy="53" r="47" fill="none" stroke="#FF6B00" stroke-width="3" opacity="0.9"/>
       <circle cx="50" cy="53" r="42" fill="none" stroke="#FFD700" stroke-width="2" opacity="0.6"/>`
    : i === 3
    ? `<circle cx="50" cy="53" r="44" fill="none" stroke="#FF4500" stroke-width="1.5" opacity="0.5"/>`
    : "";

  const crownEl = i === 4 ? `<text x="50" y="11" text-anchor="middle" font-size="13">&#x26A1;</text>` : "";
  const fireEl  = i >= 3  ? `<text x="9" y="80" font-size="15">&#x1F525;</text><text x="66" y="80" font-size="15">&#x1F525;</text>` : "";

  const eyebrowEl = i >= 2
    ? `<path d="M 37 29 L 45 31" stroke="${dc}" stroke-width="2.5" stroke-linecap="round"/>
       <path d="M 63 29 L 55 31" stroke="${dc}" stroke-width="2.5" stroke-linecap="round"/>`
    : "";

  const muscleEl = i >= 2
    ? `<ellipse cx="39" cy="73" rx="${5 + i}" ry="${3 + i}" fill="${dc}" opacity="0.25"/>
       <ellipse cx="61" cy="73" rx="${5 + i}" ry="${3 + i}" fill="${dc}" opacity="0.25"/>`
    : "";

  const badgeEl = i === 4
    ? `<text x="50" y="99" text-anchor="middle" font-size="6" fill="#FFD700" font-weight="bold">&#x26A1; ZEUS BULL &#x26A1;</text>`
    : i === 3
    ? `<text x="50" y="99" text-anchor="middle" font-size="6.5" fill="${hc}">&#x1F434; IRON BULL</text>`
    : "";

  const hornTY = 25 - i * 1.5;

  return enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  ${glowEl}${crownEl}
  <path d="M 38 ${hornTY} Q ${38 - hl} ${15 - i * 2} ${35 - hw} ${10 - i}" fill="${hc}"/>
  <path d="M 62 ${hornTY} Q ${62 + hl} ${15 - i * 2} ${65 + hw} ${10 - i}" fill="${hc}"/>
  <ellipse cx="50" cy="72" rx="${bw}" ry="${bh}" fill="${bc}"/>
  ${muscleEl}
  <ellipse cx="50" cy="52" rx="${bw - 3}" ry="${bh - 2}" fill="${bc}"/>
  <ellipse cx="50" cy="38" rx="18" ry="16" fill="${bc}"/>
  <ellipse cx="50" cy="50" rx="11" ry="8" fill="${snouts[i]}"/>
  <circle cx="41" cy="34" r="4" fill="#111"/>
  <circle cx="59" cy="34" r="4" fill="#111"/>
  <circle cx="42.2" cy="32.8" r="1.6" fill="white"/>
  <circle cx="60.2" cy="32.8" r="1.6" fill="white"/>
  ${eyebrowEl}
  <ellipse cx="46" cy="52" rx="3" ry="2.5" fill="${dc}"/>
  <ellipse cx="54" cy="52" rx="3" ry="2.5" fill="${dc}"/>
  <ellipse cx="32" cy="35" rx="6" ry="9" fill="${bc}"/>
  <ellipse cx="68" cy="35" rx="6" ry="9" fill="${bc}"/>
  <ellipse cx="32" cy="35" rx="3.5" ry="5.5" fill="#D4A090"/>
  <ellipse cx="68" cy="35" rx="3.5" ry="5.5" fill="#D4A090"/>
  <rect x="${43 - legW / 2}" y="84" width="${legW}" height="12" rx="${legW / 3}" fill="${dc}"/>
  <rect x="${57 - legW / 2}" y="84" width="${legW}" height="12" rx="${legW / 3}" fill="${dc}"/>
  <ellipse cx="43" cy="96" rx="${legW + 1}" ry="3" fill="#1A1002"/>
  <ellipse cx="57" cy="96" rx="${legW + 1}" ry="3" fill="#1A1002"/>
  ${fireEl}${badgeEl}
</svg>`);
}

/* ================================================================
   PERSON (사람) - 꼬마 헬린이에서 전설의 챔피언으로
   ================================================================ */
function personStage(i: number): string {
  const shoulder = [12, 15, 18, 22, 26][i];
  const bodyW    = [10, 13, 16, 20, 24][i];
  const armW     = [3,  5,  7,  10, 13][i];
  const legW     = [4,  5,  6,  8,  10][i];
  const neckW    = [4,  4,  5,  6,  7][i];
  const armAng   = [5,  15, 28, 45, 58][i];
  const armY     = [70, 68, 64, 60, 55][i];
  const larmX    = 50 - shoulder - armW;
  const rarmX    = 50 + shoulder + armW;

  const shirts = ["#4A90D9", "#2E7BC4", "#1A5FA8", "#E67E00", "#FFD700"];
  const pants  = ["#6B7280", "#555", "#444", "#333", "#222"];
  const sc = shirts[i];
  const pc = pants[i];
  const skin = "#FFCC99";
  const hair = "#3B2A1A";

  const glowEl = i === 4
    ? `<circle cx="50" cy="50" r="48" fill="none" stroke="#FFD700" stroke-width="3" opacity="0.9"/>
       <circle cx="50" cy="50" r="43" fill="none" stroke="#FFA500" stroke-width="1.5" opacity="0.5"/>`
    : i === 3
    ? `<circle cx="50" cy="50" r="46" fill="none" stroke="#FF8C00" stroke-width="1.5" opacity="0.5"/>`
    : "";

  const crownEl = i === 4 ? `<text x="50" y="11" text-anchor="middle" font-size="14">&#x1F3C6;</text>` : "";
  const fireEl  = i >= 3  ? `<text x="9" y="83" font-size="14">&#x26A1;</text><text x="69" y="83" font-size="14">&#x26A1;</text>` : "";

  const bicepL = i >= 2
    ? `<ellipse cx="${larmX + 2}" cy="${armY - 6}" rx="${armW + 3}" ry="${armW + 2}" fill="${skin}" transform="rotate(${-(armAng + 15)},${larmX + 2},${armY - 6})"/>`
    : "";
  const bicepR = i >= 2
    ? `<ellipse cx="${rarmX - 2}" cy="${armY - 6}" rx="${armW + 3}" ry="${armW + 2}" fill="${skin}" transform="rotate(${armAng + 15},${rarmX - 2},${armY - 6})"/>`
    : "";

  const muscleLines = i >= 2
    ? `<line x1="${50 - bodyW / 2 + 4}" y1="67" x2="${50 - bodyW / 2 + 4}" y2="80" stroke="${sc}" stroke-width="${0.8 * i}" opacity="0.25"/>
       <line x1="50" y1="65" x2="50" y2="81" stroke="${sc}" stroke-width="${0.8 * i}" opacity="0.25"/>
       <line x1="${50 + bodyW / 2 - 4}" y1="67" x2="${50 + bodyW / 2 - 4}" y2="80" stroke="${sc}" stroke-width="${0.8 * i}" opacity="0.25"/>`
    : "";

  const smile = i <= 1
    ? `<path d="M 45 46 Q 50 51 55 46" stroke="#C4866A" stroke-width="1.5" fill="none" stroke-linecap="round"/>`
    : `<path d="M 44 46 Q 50 44 56 46" stroke="#C4866A" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;

  const cheeks = i === 0
    ? `<circle cx="38" cy="44" r="4" fill="#FFB0B0" opacity="0.5"/>
       <circle cx="62" cy="44" r="4" fill="#FFB0B0" opacity="0.5"/>`
    : "";

  const badgeEl = i === 4
    ? `<text x="50" y="99" text-anchor="middle" font-size="6" fill="#FFD700" font-weight="bold">&#x1F451; THE GREAT &#x1F451;</text>`
    : i === 3
    ? `<text x="50" y="99" text-anchor="middle" font-size="6.5" fill="${sc}">&#x1F3C6; CHAMPION</text>`
    : "";

  return enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  ${glowEl}${crownEl}
  <rect x="${50 - legW * 1.5}" y="83" width="${legW}" height="13" rx="${legW / 3}" fill="${pc}"/>
  <rect x="${50 + legW * 0.5}" y="83" width="${legW}" height="13" rx="${legW / 3}" fill="${pc}"/>
  <ellipse cx="${50 - legW}" cy="96" rx="${legW + 2}" ry="3" fill="#222"/>
  <ellipse cx="${50 + legW}" cy="96" rx="${legW + 2}" ry="3" fill="#222"/>
  <rect x="${50 - bodyW}" y="60" width="${bodyW * 2}" height="24" rx="5" fill="${sc}"/>
  ${muscleLines}
  <ellipse cx="${50 - shoulder}" cy="64" rx="${armW + 2}" ry="${armW + 2}" fill="${skin}"/>
  <ellipse cx="${50 + shoulder}" cy="64" rx="${armW + 2}" ry="${armW + 2}" fill="${skin}"/>
  ${bicepL}${bicepR}
  <ellipse cx="${larmX}" cy="${armY}" rx="${armW}" ry="${armW + 6}" fill="${skin}" transform="rotate(${-armAng},${larmX},${armY})"/>
  <ellipse cx="${rarmX}" cy="${armY}" rx="${armW}" ry="${armW + 6}" fill="${skin}" transform="rotate(${armAng},${rarmX},${armY})"/>
  <circle cx="${larmX - 1}" cy="${armY + armW + 5}" r="${armW + 1}" fill="${skin}"/>
  <circle cx="${rarmX + 1}" cy="${armY + armW + 5}" r="${armW + 1}" fill="${skin}"/>
  <rect x="${50 - neckW}" y="51" width="${neckW * 2}" height="11" rx="${neckW / 2}" fill="${skin}"/>
  <circle cx="50" cy="40" r="18" fill="${skin}"/>
  <ellipse cx="50" cy="24" rx="17" ry="8" fill="${hair}"/>
  <ellipse cx="33" cy="34" rx="5" ry="10" fill="${hair}"/>
  <ellipse cx="67" cy="34" rx="5" ry="10" fill="${hair}"/>
  <circle cx="43" cy="40" r="3.5" fill="#111"/>
  <circle cx="57" cy="40" r="3.5" fill="#111"/>
  <circle cx="44" cy="39" r="1.4" fill="white"/>
  <circle cx="58" cy="39" r="1.4" fill="white"/>
  <path d="M ${39 + i} ${34 - i * 0.3} L 47 ${34 - i * 0.5}" stroke="${hair}" stroke-width="${1 + i * 0.2}" stroke-linecap="round"/>
  <path d="M 53 ${34 - i * 0.5} L ${61 - i} ${34 - i * 0.3}" stroke="${hair}" stroke-width="${1 + i * 0.2}" stroke-linecap="round"/>
  ${smile}${cheeks}
  ${fireEl}${badgeEl}
</svg>`);
}

// Export all 20 character stage SVGs as data URLs
export const CHARACTER_STAGE_SVGS: Record<string, [string, string, string, string, string]> = {
  quokka: [0, 1, 2, 3, 4].map((i) => quokkaStage(i)) as [string, string, string, string, string],
  chick:  [0, 1, 2, 3, 4].map((i) => chickStage(i))  as [string, string, string, string, string],
  bull:   [0, 1, 2, 3, 4].map((i) => bullStage(i))   as [string, string, string, string, string],
  person: [0, 1, 2, 3, 4].map((i) => personStage(i)) as [string, string, string, string, string],
};
