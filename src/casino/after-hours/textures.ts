import * as THREE from 'three';
import { featuredProjects } from '../content';

const HAND = '"Reenie Beanie","Bradley Hand","Segoe Print",cursive';
const SERIF = '"Cormorant Garamond",Georgia,serif';
const SANS = '"DM Sans",Arial,sans-serif';
const PAGE = { width: 1024, height: 1400 };
const PLUM = '#a8433a';
const INK = '#25262b';

export const chrome = { color: '#c9c7bf', metalness: 1, roughness: .17 };
export const brass = { color: '#a98a57', metalness: .9, roughness: .3 };

/** One handwritten line. The notebook writes them in this order as the page scrolls. */
export type InkLine = { text: string; x: number; y: number; size: number; width: number };

function rng(start: number) {
  let seed = start;
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

export function createStudyTextures(onRepaint?: () => void) {
  const painters: Array<() => void> = [];
  const owned: THREE.Texture[] = [];
  let disposed = false;

  const texture = (width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void, usesFonts = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('The study could not prepare its materials.');
    draw(context);
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.anisotropy = 8;
    owned.push(result);
    if (usesFonts) painters.push(() => { canvas.width = width; draw(context); result.needsUpdate = true; });
    return result;
  };

  const wood = texture(1024, 1024, ctx => {
    const random = rng(1741);
    ctx.fillStyle = '#5c3b29'; ctx.fillRect(0, 0, 1024, 1024);
    for (let line = 0; line < 1700; line++) {
      const y = random() * 1024;
      ctx.strokeStyle = `rgba(${random() > .42 ? '24,11,8' : '196,140,88'},${.03 + random() * .1})`;
      ctx.lineWidth = .2 + random() * 2.3;
      ctx.beginPath();
      for (let x = 0; x <= 1024; x += 16) {
        const offset = Math.sin(x * .008 + y * .017) * (3 + Math.sin(y * .02) * 3);
        if (!x) ctx.moveTo(x, y + offset); else ctx.lineTo(x, y + offset);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const x = random() * 1024, y = random() * 1024;
      for (let ring = 0; ring < 14; ring++) {
        ctx.strokeStyle = `rgba(24,10,6,${.06 - ring * .002})`;
        ctx.beginPath(); ctx.ellipse(x, y, 28 + ring * 13, 3 + ring * 1.6, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;

  const felt = texture(512, 512, ctx => {
    const random = rng(733);
    ctx.fillStyle = '#1f3a2e'; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 52000; i++) {
      ctx.fillStyle = random() > .5 ? 'rgba(214,170,192,.06)' : 'rgba(0,0,0,.08)';
      ctx.fillRect(random() * 512, random() * 512, 1, 2);
    }
  });
  felt.wrapS = felt.wrapT = THREE.RepeatWrapping;
  felt.repeat.set(5, 4);

  const paperGrain = (ctx: CanvasRenderingContext2D, seed: number, gutter: 'left' | 'right') => {
    const random = rng(seed);
    ctx.fillStyle = '#ebe0c8'; ctx.fillRect(0, 0, PAGE.width, PAGE.height);
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = `rgba(96,69,43,${random() * .08})`;
      ctx.fillRect(random() * PAGE.width, random() * PAGE.height, 1, 1);
    }
    const fade = gutter === 'left'
      ? ctx.createLinearGradient(0, 0, 110, 0)
      : ctx.createLinearGradient(PAGE.width, 0, PAGE.width - 110, 0);
    fade.addColorStop(0, 'rgba(58,38,30,.42)'); fade.addColorStop(1, 'rgba(58,38,30,0)');
    ctx.fillStyle = fade; ctx.fillRect(0, 0, PAGE.width, PAGE.height);
  };
  const ruleLines = (ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = '#c9bca2'; ctx.lineWidth = 1.4;
    for (let y = 255; y < 1320; y += 85) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(990, y); ctx.stroke(); }
    ctx.strokeStyle = '#c98479'; ctx.beginPath(); ctx.moveTo(112, 40); ctx.lineTo(112, 1360); ctx.stroke();
  };

  const pageRight = texture(PAGE.width, PAGE.height, ctx => {
    paperGrain(ctx, 91, 'left'); ruleLines(ctx);
    ctx.fillStyle = PLUM; ctx.font = `500 24px ${SANS}`; ctx.fillText('FIELD NOTES  /  01', 130, 92);
  }, true);

  const pageLeft = texture(PAGE.width, PAGE.height, ctx => {
    paperGrain(ctx, 277, 'right'); ruleLines(ctx);
    ctx.fillStyle = '#403f3d'; ctx.font = `92px ${HAND}`; ctx.fillText('House rules', 130, 170);
    ctx.font = `76px ${HAND}`;
    [['1. Write the question down first.', 340], ['2. Assume the backtest is lying.', 510], ['3. One more round is not a plan.', 680]]
      .forEach(([line, y]) => ctx.fillText(String(line), 130, Number(y)));
    ctx.fillStyle = '#7f7770'; ctx.font = `62px ${HAND}`; ctx.fillText('(see rule 3.)', 620, 850);
  }, true);

  const titleLeaf = texture(PAGE.width, PAGE.height, ctx => {
    paperGrain(ctx, 519, 'left');
    ctx.fillStyle = '#403f3d'; ctx.textAlign = 'center';
    ctx.font = `italic 500 92px ${SERIF}`; ctx.fillText('Field notes.', 530, 560);
    ctx.font = `500 24px ${SANS}`; ctx.fillStyle = PLUM; ctx.fillText('NOTHING HERE HAS BEEN PEER REVIEWED', 530, 650);
    ctx.fillStyle = '#5f5a55'; ctx.fillText('(BY ANYONE WHO LIKES ME)', 530, 695);
  }, true);

  const endpaper = texture(512, 700, ctx => {
    ctx.fillStyle = '#3a1a17'; ctx.fillRect(0, 0, 512, 700);
    ctx.strokeStyle = '#b69764'; ctx.globalAlpha = .28; ctx.lineWidth = 1.5;
    for (let x = -700; x < 1200; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 700, 700); ctx.stroke(); }
  });

  const cover = texture(768, 1024, ctx => {
    const random = rng(61);
    ctx.fillStyle = '#4a1f1c'; ctx.fillRect(0, 0, 768, 1024);
    for (let i = 0; i < 26000; i++) { ctx.fillStyle = 'rgba(244,214,177,.04)'; ctx.fillRect(random() * 768, random() * 1024, 1, 2); }
    ctx.strokeStyle = '#b4935c'; ctx.lineWidth = 2; ctx.strokeRect(46, 46, 676, 932);
    ctx.fillStyle = '#cdb27b'; ctx.textAlign = 'center'; ctx.font = `500 25px ${SANS}`; ctx.fillText('NOT QUITE FINISHED', 384, 244);
    ctx.font = `italic 500 92px ${SERIF}`; ctx.fillText('A work', 384, 452); ctx.fillText('in progress.', 384, 548);
    ctx.font = `500 21px ${SANS}`; ctx.fillText('PIYUSH KARIWAL', 384, 838);
  }, true);

  /* The handwriting sits on its own transparent layer so it can be written on scroll. */
  const writing: InkLine[] = [
    { text: 'What if?', x: 130, y: 205, size: 150, width: 0 },
    { text: 'three things that disagree', x: 150, y: 340, size: 88, width: 0 },
    { text: 'could share one risk budget?', x: 150, y: 425, size: 88, width: 0 },
    { text: 'the signal had to answer', x: 150, y: 595, size: 88, width: 0 },
    { text: 'to its stop-loss?', x: 150, y: 680, size: 88, width: 0 },
    { text: 'the order didn’t have to', x: 150, y: 850, size: 88, width: 0 },
    { text: 'go all at once?', x: 150, y: 935, size: 88, width: 0 },
  ];
  /* Same order as the featured projects: portfolio, trading bot, execution. */
  const marks = [{ suit: '♦', y: 340 }, { suit: '♣', y: 595 }, { suit: '♠', y: 850 }];

  const ink = texture(PAGE.width, PAGE.height, ctx => {
    ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic';
    writing.forEach(line => {
      ctx.font = `${line.size}px ${HAND}`;
      ctx.fillText(line.text, line.x, line.y);
      line.width = ctx.measureText(line.text).width;
    });
    ctx.font = `46px ${SERIF}`;
    marks.forEach(mark => { ctx.fillStyle = mark.suit === '♦' ? PLUM : INK; ctx.fillText(mark.suit, 62, mark.y - 2); });
  }, true);

  /* Each pixel stores the moment it is written, from 0 to 1. A shader compares it with scroll. */
  const inkMask = texture(256, 350, ctx => {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 256, 350);
    const scale = .25, total = writing.length;
    writing.forEach((line, index) => {
      const from = index / total, to = (index + 1) / total;
      const gradient = ctx.createLinearGradient(line.x * scale, 0, (line.x + Math.max(line.width, 200)) * scale, 0);
      const shade = (value: number) => { const v = Math.round(value * 255); return `rgb(${v},${v},${v})`; };
      gradient.addColorStop(0, shade(from)); gradient.addColorStop(1, shade(to));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, (line.y - line.size * .9) * scale, 256, line.size * 1.25 * scale);
    });
    ctx.fillStyle = 'rgb(0,0,0)';
    marks.forEach(mark => ctx.fillRect(40 * scale, (mark.y - 50) * scale, 56 * scale, 60 * scale));
  }, true);
  inkMask.colorSpace = THREE.NoColorSpace;

  /* Only visible once the lamp is off. */
  const glowCover = texture(512, 700, ctx => {
    ctx.clearRect(0, 0, 512, 700);
    ctx.shadowColor = '#ffb765'; ctx.shadowBlur = 26; ctx.fillStyle = '#ffd59a'; ctx.textAlign = 'center';
    ctx.font = `70px ${SERIF}`; ctx.fillText('♦', 256, 455);
    ctx.font = `italic 500 64px ${SERIF}`; ctx.fillText('IX', 256, 525);
  }, true);
  const glowPage = texture(PAGE.width, PAGE.height, ctx => {
    ctx.clearRect(0, 0, PAGE.width, PAGE.height);
    ctx.shadowColor = '#ffb765'; ctx.shadowBlur = 22; ctx.fillStyle = '#ffd59a';
    ctx.font = `76px ${HAND}`; ctx.textAlign = 'right'; ctx.fillText('p.s. ask the nine.', 985, 92);
    ctx.font = `76px ${HAND}`; ctx.fillText('it knows about the drawer.', 960, 1180);
  }, true);

  const cardBase = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#f3ebd9'; ctx.fillRect(0, 0, 512, 716);
    ctx.strokeStyle = '#d4c8ae'; ctx.lineWidth = 2; ctx.strokeRect(20, 20, 472, 676);
  };
  const back = texture(512, 716, ctx => {
    ctx.fillStyle = '#4a1f1c'; ctx.fillRect(0, 0, 512, 716);
    ctx.strokeStyle = '#bd9c68'; ctx.lineWidth = 3; ctx.strokeRect(24, 24, 464, 668); ctx.strokeRect(34, 34, 444, 648);
    ctx.save(); ctx.beginPath(); ctx.rect(34, 34, 444, 648); ctx.clip();
    ctx.globalAlpha = .42; ctx.lineWidth = 2;
    for (let x = -716; x < 1228; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 716, 716); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 716, 716); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#4a1f1c'; ctx.beginPath(); ctx.ellipse(256, 358, 84, 108, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dcc89e'; ctx.font = `92px ${SERIF}`; ctx.textAlign = 'center'; ctx.fillText('?', 256, 386);
  }, true);

  /* Three real projects, in the order the notebook asks about them. */
  const projectCards = featuredProjects.map(project => texture(512, 716, ctx => {
    cardBase(ctx);
    const accent = project.suit === '♦' ? PLUM : INK;
    ctx.fillStyle = accent;
    ctx.font = `500 58px ${SERIF}`; ctx.fillText(project.number, 42, 88);
    ctx.font = `52px ${SERIF}`; ctx.fillText(project.suit, 44, 142);
    ctx.textAlign = 'center';
    ctx.font = `190px ${SERIF}`; ctx.fillText(project.suit, 256, 348);
    ctx.fillStyle = INK; ctx.font = `500 54px ${SERIF}`;
    const words = project.title.split(' ');
    const lines: string[] = []; let current = '';
    words.forEach(word => {
      const attempt = current ? `${current} ${word}` : word;
      if (ctx.measureText(attempt).width > 420 && current) { lines.push(current); current = word; } else current = attempt;
    });
    lines.push(current);
    lines.slice(0, 3).forEach((line, index) => ctx.fillText(line, 256, 470 + index * 56));
    ctx.fillStyle = '#5f5a55'; ctx.font = `500 20px ${SANS}`;
    ctx.fillText(project.category.toUpperCase(), 256, 668);
  }, true));

  const nine = texture(512, 716, ctx => {
    cardBase(ctx);
    ctx.fillStyle = PLUM;
    ctx.font = `500 62px ${SERIF}`; ctx.fillText('9', 44, 92);
    ctx.font = `52px ${SERIF}`; ctx.fillText('♦', 42, 146);
    ctx.textAlign = 'center'; ctx.font = `72px ${SERIF}`;
    [[166, 200], [346, 200], [166, 305], [346, 305], [256, 358], [166, 412], [346, 412], [166, 516], [346, 516]]
      .forEach(([x, y]) => ctx.fillText('♦', x, y + 22));
    ctx.save(); ctx.translate(512, 716); ctx.rotate(Math.PI); ctx.textAlign = 'left';
    ctx.font = `500 62px ${SERIF}`; ctx.fillText('9', 44, 92);
    ctx.font = `52px ${SERIF}`; ctx.fillText('♦', 42, 146);
    ctx.restore();
  }, true);

  const note = texture(768, 512, ctx => {
    ctx.fillStyle = '#e4d7b6'; ctx.fillRect(0, 0, 768, 512); ctx.fillStyle = '#57453e';
    ctx.textAlign = 'center'; ctx.font = `italic 500 62px ${SERIF}`;
    ctx.fillText('Finally.', 384, 190); ctx.fillText('Someone with a plan.', 384, 270);
    ctx.font = `500 19px ${SANS}`; ctx.fillText('THE FLOOR PLAN IS YOURS TO INSPECT.', 384, 398);
  }, true);

  const night = texture(512, 768, ctx => {
    const sky = ctx.createLinearGradient(0, 0, 0, 768);
    sky.addColorStop(0, '#0d1526'); sky.addColorStop(.72, '#1b2a44'); sky.addColorStop(1, '#2b3244');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 512, 768);
    const moon = ctx.createRadialGradient(365, 180, 8, 365, 180, 210);
    moon.addColorStop(0, 'rgba(226,232,246,.95)'); moon.addColorStop(.09, 'rgba(190,206,232,.5)'); moon.addColorStop(1, 'rgba(120,150,200,0)');
    ctx.fillStyle = moon; ctx.fillRect(0, 0, 512, 768);
    const random = rng(404);
    ctx.fillStyle = '#0a0f1a'; ctx.fillRect(0, 640, 512, 128);
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = random() > .5 ? 'rgba(232,186,120,.75)' : 'rgba(180,200,226,.6)';
      ctx.fillRect(random() * 512, 650 + random() * 110, 3, 5);
    }
  });

  const curtain = texture(256, 512, ctx => {
    for (let x = 0; x < 256; x++) {
      const fold = .5 + .5 * Math.sin(x * .16) * Math.sin(x * .043 + 1);
      ctx.fillStyle = `rgb(${34 + fold * 34},${18 + fold * 14},${34 + fold * 28})`;
      ctx.fillRect(x, 0, 1, 512);
    }
  });

  const contact = texture(256, 256, ctx => {
    const blob = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
    blob.addColorStop(0, 'rgba(5,2,6,.92)'); blob.addColorStop(.55, 'rgba(5,2,6,.42)'); blob.addColorStop(1, 'rgba(5,2,6,0)');
    ctx.fillStyle = blob; ctx.fillRect(0, 0, 256, 256);
  });
  const glow = texture(256, 256, ctx => {
    const blob = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    blob.addColorStop(0, 'rgba(255,230,190,1)'); blob.addColorStop(.28, 'rgba(255,190,120,.42)'); blob.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = blob; ctx.fillRect(0, 0, 256, 256);
  });
  const cone = texture(8, 256, ctx => {
    const fade = ctx.createLinearGradient(0, 0, 0, 256);
    fade.addColorStop(0, 'rgba(255,214,160,.85)'); fade.addColorStop(.7, 'rgba(255,200,140,.14)'); fade.addColorStop(1, 'rgba(255,190,130,0)');
    ctx.fillStyle = fade; ctx.fillRect(0, 0, 8, 256);
  });

  const environment = texture(1024, 512, ctx => {
    ctx.fillStyle = '#0e1117'; ctx.fillRect(0, 0, 1024, 512);
    const warm = ctx.createRadialGradient(300, 150, 0, 300, 150, 260);
    warm.addColorStop(0, '#d9a56f'); warm.addColorStop(1, 'rgba(24,28,36,0)');
    ctx.fillStyle = warm; ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#9db0cc'; ctx.fillRect(700, 90, 110, 210);
    ctx.fillStyle = '#f0d6a4'; ctx.fillRect(250, 120, 44, 140);
  });
  environment.mapping = THREE.EquirectangularReflectionMapping;

  /* Canvas fonts do not trigger a download, so request them and repaint. */
  const fontsReady = typeof document !== 'undefined' && document.fonts
    ? Promise.all([`88px "Reenie Beanie"`, `500 62px "Cormorant Garamond"`, `italic 500 62px "Cormorant Garamond"`, `500 24px "DM Sans"`].map(font => document.fonts.load(font)))
    : Promise.resolve([]);
  fontsReady.then(() => {
    if (disposed) return;
    painters.forEach(paint => paint()); // In creation order: the mask reads widths the ink layer measures.
    onRepaint?.();
  }).catch(() => { /* The fallback fonts remain legible. */ });

  return {
    wood, felt, pageRight, pageLeft, titleLeaf, endpaper, cover, ink, inkMask, glowCover, glowPage,
    back, projectCards, nine, note, night, curtain, contact, glow, cone, environment, writing,
    dispose: () => { disposed = true; owned.forEach(item => item.dispose()); },
  };
}

export type StudyTextures = ReturnType<typeof createStudyTextures>;
export const pageSize = PAGE;
