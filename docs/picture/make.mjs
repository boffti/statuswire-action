// Run: node docs/picture/make.mjs   (writes docs/images/run*.svg, the moving picture at the top of the README)
// One loop: the step asks statuswire, Stripe has an incident, a test fails, the job asks again and shows the answer.
// CSS moves it and nothing in it runs, so it plays inside an <img>. Without its animation (or when the reader asked for
// less motion) every part is in its last state: the answer. The look is that of /v1/your-app.svg in statuswire-feeds.
// The logos come from there too. The fonts are Geist and Geist Mono (THIRD_PARTY_NOTICES.md), cut to plain ASCII.
import { readFileSync, writeFileSync } from "node:fs";

const file = (name) => readFileSync(new URL(name, import.meta.url));
const data = (name, type) => `data:${type};base64,${file(name).toString("base64")}`;

// ---------- the story, in seconds ----------
const LOOP = 15, CLOSE = 14.1, BACK = 14.35; // the answer goes, then everything returns to the start
const T = { ask: [0.3, 1], told: [1, 1.6], step: 1.7, checkout: 2.4, incident: 3.5, fail: 5, why: [5.9, 6.7], answer: [6.9, 7.6], open: 7.6, lines: [7.9, 8.3, 8.6, 9.1] };

const THEME = { // as in lib/your-app.ts there
  dark: { page: "#141414", card: "#1b1b1b", line: "#2e2e2e", text: "#ededed", quiet: "#8f8f8f", red: "#e5484d", green: "#34c77b", redcard: "#2b1719" },
  light: { page: "#ffffff", card: "#fafafa", line: "#e0e0e0", text: "#171717", quiet: "#6f6f6f", red: "#d92d33", green: "#1f9d5c", redcard: "#fdf0f0" },
};
const SERVICES = [["github", "GitHub", "Code"], ["npm", "npm", "Packages"], ["stripe", "Stripe", "Payments"]];
const STEPS = [["Run boffti/statuswire-action@v1", 0, T.step], ["Run actions/checkout@v7", T.step, T.checkout], ["Run npm ci &amp;&amp; npm test", T.checkout, T.fail]];
// Short lines of what the command prints. The README has the whole text.
const ANSWER = [[27, 0, "This job failed."], [54, 0, "Incident  Stripe: Elevated API errors"], [73, 10, "Since 13:07 UTC, still open"], [104, 0, "Nothing reported at that time: GitHub, npm"]];
const ALT = "An example. A job runs its tests while statuswire reads the status pages of GitHub, npm and Stripe. Stripe reports an incident, a test fails, and the job asks statuswire. The answer: Stripe, elevated API errors, still open. Nothing reported at that time: GitHub, npm.";

// ---------- where things are ----------
const JOB = { w: 338, h: 144, panel: 128, down: 68 }; // `down`: how much lower the job is until the answer needs the room
const LAYOUT = {
  wide: {
    w: 838, h: 332, box: [288, 124, 120, 84], logo: 100, job: [474, 26], bad: "Elevated API errors",
    card: { w: 196, h: 62, at: (k) => [26, 26 + k * 109], logo: [12, 12, 38], name: [61, 29, 17.5], need: [61, 47, 13] },
    wire: (k) => `M222 ${57 + k * 109}C255 ${57 + k * 109} 255 ${144 + k * 22} 288 ${144 + k * 22}`,
    link: "M408 166C441 166 441 130 474 130",
  },
  phone: {
    w: 360, h: 540, box: [115, 134, 130, 80], logo: 106, job: [11, 252], bad: "Incident",
    card: { w: 109, h: 84, at: (k) => [8 + k * 117.5, 8], logo: [38.5, 10, 32], name: [54.5, 58, 15], need: [54.5, 74, 12], middle: true },
    wire: (k) => `M${62.5 + k * 117.5} 92C${62.5 + k * 117.5} 116 ${152 + k * 28} 110 ${152 + k * 28} 134`,
    link: "M180 214V320",
  },
};

// ---------- drawing ----------
function draw(shape, theme) {
  const L = LAYOUT[shape], c = THEME[theme], { card } = L, [bx, by, bw, bh] = L.box, [jx, jy] = L.job;
  const pc = (s) => `${+((s / LOOP) * 100).toFixed(2)}%`;
  let frames = "", n = 0;
  const move = (steps, still = "") => (frames += `.k${++n}{${still}animation:k${n} ${LOOP}s linear infinite}@keyframes k${n}{${steps}}`, `k${n}`);
  // Seen from `from` until the end of the loop. Its still state is seen.
  const show = (from, fade = 0.25, until = BACK) => move(`0%,${pc(from)}{opacity:0}${pc(from + fade)},${pc(until)}{opacity:1}${pc(until + 0.25)},to{opacity:0}`);
  // The other way round: gone from `from` on, and in the still.
  const hide = (from, fade = 0.25) => move(`0%,${pc(from)}{opacity:1}${pc(from + fade)},${pc(BACK)}{opacity:0}${pc(BACK + 0.25)},to{opacity:1}`, "opacity:0;");
  const travel = ([from, to], a, b) => move(`0%,${pc(from)}{opacity:0;stroke-dashoffset:${a}}${pc(from + 0.01)}{opacity:1}${pc(to - 0.01)}{opacity:1}${pc(to)},to{opacity:0;stroke-dashoffset:${b}}`, "opacity:0;");
  const [LEFT, RIGHT] = [[-100, 12], [12, -100]]; // along `link`, which is drawn from statuswire to the job

  let wires = "", cards = "";
  SERVICES.forEach(([id, name, need], k) => {
    const d = L.wire(k), [x, y] = card.at(k), bad = id === "stripe";
    const calm = `<path class="ok" d="${d}"/><path class="p" pathLength="100" d="${d}" style="animation-delay:${-k * 1.2}s"/>`;
    wires += bad ? `<g class="${hide(T.incident)}">${calm}</g><path class="bad ${show(T.incident)}" d="${d}"/>` : calm;
    const face = (red) => `<rect width="${card.w}" height="${card.h}" rx="10" fill="${red ? c.redcard : c.card}" stroke="${red ? c.red : c.line}"${red ? ' stroke-width="2"' : ""}/>` +
      `<rect x="${card.logo[0] - 0.5}" y="${card.logo[1] - 0.5}" width="${card.logo[2] + 1}" height="${card.logo[2] + 1}" rx="9.5" fill="#fff" fill-opacity=".35"/><use href="#${id}" x="${card.logo[0]}" y="${card.logo[1]}"/>` +
      `<g${card.middle ? ' text-anchor="middle"' : ""}><text class="m" x="${card.name[0]}" y="${card.name[1]}" font-size="${card.name[2]}">${name}</text><text x="${card.need[0]}" y="${card.need[1]}" font-size="${card.need[2]}" fill="${red ? c.red : c.quiet}">${red ? L.bad : need}</text></g>`;
    cards += `<g transform="translate(${x} ${y})">${face(false)}${bad ? `<g class="${show(T.incident)}">${face(true)}</g>` : ""}</g>`;
  });

  // The mark above the name, as in the logo files.
  const logo = file(`../images/statuswire-stacked-${theme}.svg`).toString().replace(/^[^]*?<\/title>|<\/svg>\s*$/g, "").replace(/ id="[^"]*"/g, "");
  const box = `x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10"`, size = L.logo / 447;
  const asked = move(`0%,${pc(T.why[1])}{opacity:0}${pc(T.why[1] + 0.15)},${pc(T.answer[0])}{opacity:1}${pc(T.answer[1])},to{opacity:0}`, "opacity:0;");
  const middle = `<rect ${box} fill="${c.card}" stroke="${c.quiet}"/><rect class="${asked}" ${box} stroke="${c.text}" stroke-width="2"/><g transform="translate(${bx + (bw - L.logo) / 2} ${by + (bh - 245 * size) / 2}) scale(${size.toFixed(4)})">${logo}</g>`;

  const link = (cls, colour, width) => `<path class="${cls}" pathLength="100" d="${L.link}" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="12 200"/>`;
  const links = `<path class="dim" d="${L.link}"/>` + link(travel(T.ask, ...LEFT), c.green, 3) + link(travel(T.told, ...RIGHT), c.green, 3) + link(travel(T.why, ...LEFT), c.text, 3.5) + link(travel(T.answer, ...RIGHT), c.red, 4.5);

  // Each step's marks lie on top of each other: waiting, running, done.
  const mark = (y, runs, ends, failed) => `<g transform="translate(25 ${y})">${runs ? `<circle r="6.5" stroke="${c.quiet}" stroke-width="1.5" opacity=".6"/>` : ""}` +
    `<g${runs ? ` class="${show(runs)}"` : ""}><circle r="8" fill="${c.card}"/><circle class="r" r="6.5" stroke="${c.quiet}" stroke-width="2" stroke-dasharray="27 14"/></g>` +
    `<g class="${show(ends, 0.15)}"><circle r="8.5" fill="${failed ? c.red : c.green}"/><path d="${failed ? "M-3-3l6 6M3-3l-6 6" : "M-3.6.3l2.5 2.5L3.6-2.4"}" stroke="${c.page}" stroke-width="2"/></g></g>`;
  const job = `<rect width="${JOB.w}" height="${JOB.h}" rx="10" fill="${c.card}" stroke="${c.line}"/><rect class="${show(T.fail, 0.15)}" width="${JOB.w}" height="${JOB.h}" rx="10" fill="${c.redcard}" stroke="${c.red}" stroke-width="2"/>` +
    `${mark(22, 0, T.fail, true)}<text class="m" x="43" y="28" font-size="17.5">test</text><text x="${JOB.w - 16}" y="27" font-size="13" text-anchor="end" fill="${c.quiet}">Example</text>` +
    STEPS.map(([name, runs, ends], k) => `${mark(60 + k * 29, runs, ends, k === 2)}<text x="43" y="${65 + k * 29}" font-size="15" fill="${c.text}">${name}</text>`).join("");
  const shake = move(`0%,${pc(T.fail)}{transform:none}` + [[-4, 1], [4, -1], [-3, -1], [2, 1], [-1, 0]].map(([x, y], k) => `${pc(T.fail + 0.09 * (k + 1))}{transform:translate(${x}px,${y}px)}`).join("") + `${pc(T.fail + 0.54)},to{transform:none}`);
  const EASE = "animation-timing-function:ease-in-out";
  const slide = move(`0%,${pc(T.open)}{transform:translateY(${JOB.down}px);${EASE}}${pc(T.open + 0.45)},${pc(BACK)}{transform:none;${EASE}}${pc(BACK + 0.5)},to{transform:translateY(${JOB.down}px)}`);
  const panel = `<g class="${show(T.open + 0.2, 0.3, CLOSE)}" transform="translate(0 ${JOB.h + 8})"><rect width="${JOB.w}" height="${JOB.panel}" rx="10" fill="${c.card}" stroke="${c.line}"/><path d="M10 0H4V${JOB.panel}H10A10 10 0 0 1 0 ${JOB.panel - 10}V10A10 10 0 0 1 10 0Z" fill="${c.red}"/>` +
    ANSWER.map(([y, indent, text], k) => `<text class="l${k === 1 ? " s" : ""} ${show(T.lines[k])}" x="${17 + indent * 7.2}" y="${y}">${text}</text>`).join("") + "</g>";

  const style = `@font-face{font-family:Geist;font-weight:400 500;src:url(${data("geist.woff2", "font/woff2")})}@font-face{font-family:"Geist Mono";font-weight:400 600;src:url(${data("geist-mono.woff2", "font/woff2")})}` +
    `text{font-family:Geist,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif}.m{font-weight:500;fill:${c.text}}.l{font:12px "Geist Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;fill:${c.text};white-space:pre}.s{font-weight:600}` +
    `.ok{stroke:${c.green};stroke-width:2;opacity:.45}.dim{stroke:${c.quiet};stroke-width:2;opacity:.45}.bad{stroke:${c.red};stroke-width:3.5;stroke-dasharray:7 7}` +
    `.p{stroke:${c.green};stroke-width:3;stroke-linecap:round;stroke-dasharray:9 113;stroke-dashoffset:9;animation:p 3.6s linear infinite}@keyframes p{0%{stroke-dashoffset:9}70%,to{stroke-dashoffset:-104}}` +
    `.r{animation:r 1.6s linear infinite}@keyframes r{to{transform:rotate(360deg)}}${frames}@media(prefers-reduced-motion:reduce){*{animation:none!important}.p{display:none}}`;
  const images = SERVICES.map(([id]) => `<image id="${id}" width="${card.logo[2]}" height="${card.logo[2]}" clip-path="url(#round)" href="${data(`${id}.png`, "image/png")}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.w} ${L.h}" width="${L.w}" height="${L.h}" fill="none" role="img" aria-label="${ALT}"><title>${ALT}</title><style>${style}</style>` +
    `<defs><clipPath id="round"><rect width="${card.logo[2]}" height="${card.logo[2]}" rx="9"/></clipPath>${images}</defs><rect x=".5" y=".5" width="${L.w - 1}" height="${L.h - 1}" fill="${c.page}" stroke="${c.line}"/>` +
    `${wires}${links}${middle}${cards}<g transform="translate(${jx} ${jy})">${panel}<g class="${slide}"><g class="${shake}">${job}</g></g></g></svg>\n`;
}

for (const shape of ["wide", "phone"]) for (const theme of ["light", "dark"]) {
  const svg = draw(shape, theme), name = `run${shape === "phone" ? "-phone" : ""}-${theme}.svg`;
  writeFileSync(new URL(`../images/${name}`, import.meta.url), svg);
  console.log(`docs/images/${name}, ${Math.round(svg.length / 1000)} kB`);
}
