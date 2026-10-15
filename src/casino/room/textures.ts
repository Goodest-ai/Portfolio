import * as THREE from 'three';

type Painter = (context: CanvasRenderingContext2D, width: number, height: number) => void;

function paint(width: number, height: number, painter: Painter) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) painter(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// A repeatable grain keeps the study entirely local, including its artwork.
function random(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export function createRoomTextures() {
  const wood = paint(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#39231b'; ctx.fillRect(0, 0, w, h);
    const rng = random(91);
    for (let i = 0; i < 800; i++) {
      const y = rng() * h;
      ctx.strokeStyle = `rgba(${rng() > .4 ? '126,79,43' : '12,5,3'},${rng() * .25})`;
      ctx.lineWidth = rng() * 2 + .2; ctx.beginPath(); ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * .3, y + rng() * 12, w * .7, y - rng() * 12, w, y + rng() * 5); ctx.stroke();
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const fabric = paint(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4b1823'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 ? '#571f2b' : '#43121e'; ctx.fillRect(0, y, w, 1);
    }
    ctx.strokeStyle = 'rgba(192,133,79,.12)'; ctx.lineWidth = 1;
    for (let x = -40; x < w + 40; x += 40) for (let y = -40; y < h + 40; y += 40) {
      ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.quadraticCurveTo(x + 16, y, x, y + 14);
      ctx.quadraticCurveTo(x - 16, y, x, y - 14); ctx.stroke();
    }
  });
  fabric.wrapS = fabric.wrapT = THREE.RepeatWrapping; fabric.repeat.set(3, 2);
  const felt = paint(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#144437'; ctx.fillRect(0, 0, w, h);
    const rng = random(9);
    for (let i = 0; i < 16000; i++) {
      ctx.fillStyle = rng() > .5 ? 'rgba(150,183,139,.08)' : 'rgba(0,15,10,.12)';
      ctx.fillRect(rng() * w, rng() * h, 1, 2);
    }
    ctx.strokeStyle = '#8b8354'; ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, w - 56, h - 56);
  });
  const portrait = paint(600, 800, (ctx, w, h) => {
    const backdrop = ctx.createRadialGradient(300, 290, 10, 300, 390, 470);
    backdrop.addColorStop(0, '#765338'); backdrop.addColorStop(1, '#171815');
    ctx.fillStyle = backdrop; ctx.fillRect(0, 0, w, h);
    // An original fictional sitter, painted from shapes rather than a photograph.
    ctx.fillStyle = '#242824'; ctx.beginPath(); ctx.moveTo(80, 800); ctx.quadraticCurveTo(90, 550, 235, 535);
    ctx.lineTo(365, 535); ctx.quadraticCurveTo(510, 550, 535, 800); ctx.fill();
    ctx.fillStyle = '#bea276'; ctx.beginPath(); ctx.moveTo(260, 475); ctx.lineTo(247, 565);
    ctx.lineTo(300, 625); ctx.lineTo(359, 560); ctx.lineTo(344, 473); ctx.fill();
    ctx.fillStyle = '#c6bda1'; ctx.beginPath(); ctx.moveTo(245, 550); ctx.lineTo(301, 615);
    ctx.lineTo(358, 548); ctx.lineTo(335, 687); ctx.lineTo(273, 687); ctx.fill();
    ctx.fillStyle = '#522c26'; ctx.beginPath(); ctx.moveTo(290, 615); ctx.lineTo(310, 615);
    ctx.lineTo(324, 763); ctx.lineTo(291, 799); ctx.lineTo(278, 755); ctx.fill();
    const skin = ctx.createLinearGradient(190, 0, 395, 0);
    skin.addColorStop(0, '#8f6847'); skin.addColorStop(.55, '#d5b182'); skin.addColorStop(1, '#a17c54');
    ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(300, 343, 111, 159, -.04, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#352b24'; ctx.beginPath(); ctx.moveTo(194, 340); ctx.quadraticCurveTo(150, 170, 292, 163);
    ctx.quadraticCurveTo(443, 150, 407, 336); ctx.lineTo(390, 271); ctx.quadraticCurveTo(321, 285, 250, 234);
    ctx.quadraticCurveTo(207, 269, 194, 340); ctx.fill();
    ctx.strokeStyle = '#6c4d34'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(224, 330); ctx.quadraticCurveTo(250, 315, 274, 329);
    ctx.moveTo(326, 328); ctx.quadraticCurveTo(351, 313, 376, 324); ctx.stroke();
    ctx.fillStyle = '#d7c9a2'; ctx.beginPath(); ctx.ellipse(251, 350, 25, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(351, 346, 25, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#302b20'; ctx.beginPath(); ctx.ellipse(252, 350, 7, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(350, 346, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#94704c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(298, 345);
    ctx.lineTo(285, 406); ctx.quadraticCurveTo(301, 419, 319, 406); ctx.stroke();
    ctx.strokeStyle = '#62452f'; ctx.beginPath(); ctx.moveTo(268, 447); ctx.quadraticCurveTo(308, 459, 343, 439); ctx.stroke();
    ctx.strokeStyle = '#c5a073'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(285, 471); ctx.lineTo(322, 466); ctx.stroke();
    ctx.strokeStyle = '#b69864'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(213, 354); ctx.ellipse(250, 349, 36, 25, 0, 0, Math.PI * 2);
    ctx.moveTo(314, 347); ctx.ellipse(352, 345, 36, 25, 0, 0, Math.PI * 2); ctx.moveTo(285, 346); ctx.lineTo(316, 343); ctx.stroke();
    const rng = random(19);
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = `rgba(233,204,148,${rng() * .035})`; ctx.fillRect(rng() * w, rng() * h, rng() * 8 + 1, rng() * 3 + 1);
    }
    const shade = ctx.createRadialGradient(300, 380, 170, 300, 400, 460);
    shade.addColorStop(0, 'transparent'); shade.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = shade; ctx.fillRect(0, 0, w, h);
  });
  const mirror = paint(512, 768, (ctx, w, h) => {
    const glow = ctx.createLinearGradient(0, 0, w, h);
    glow.addColorStop(0, '#6b7564'); glow.addColorStop(.42, '#303e36'); glow.addColorStop(1, '#83765b');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(200,178,122,.22)'; ctx.fillRect(82, 80, 11, 410); ctx.fillRect(410, 80, 11, 410);
    ctx.fillStyle = '#302b24'; ctx.beginPath(); ctx.ellipse(260, 590, 260, 55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#355244'; ctx.beginPath(); ctx.ellipse(260, 573, 240, 42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d2622'; ctx.fillRect(180, 630, 24, 138); ctx.fillRect(384, 630, 24, 138);
    const light = ctx.createRadialGradient(230, 175, 1, 230, 175, 160);
    light.addColorStop(0, 'rgba(255,228,158,.5)'); light.addColorStop(1, 'transparent'); ctx.fillStyle = light; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(237,228,197,.16)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(380, 45); ctx.lineTo(70, 600); ctx.stroke();
  });
  const cards = paint(256, 356, (ctx, w, h) => {
    ctx.fillStyle = '#dfd7b9'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#a89870'; ctx.lineWidth = 5; ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = '#742a28'; ctx.font = '38px Georgia'; ctx.fillText('9', 25, 50); ctx.font = '48px Georgia'; ctx.fillText('♦', 22, 96);
    ctx.font = '115px Georgia'; ctx.textAlign = 'center'; ctx.fillText('♦', w / 2, 230);
  });
  const notebook = paint(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#172d27'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#a68b4e'; ctx.lineWidth = 3; ctx.strokeRect(32, 32, w - 64, h - 64);
    ctx.fillStyle = '#c1a873'; ctx.textAlign = 'center'; ctx.font = '33px Georgia'; ctx.fillText('THE NEXT MOVE', w / 2, 210);
    ctx.font = '20px Georgia'; ctx.fillText('Notes from the study', w / 2, 255); ctx.font = '72px Georgia'; ctx.fillText('IX', w / 2, 370);
  });
  const environment = paint(1024, 512, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#564635'); gradient.addColorStop(.5, '#302e25'); gradient.addColorStop(1, '#17100b');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
    for (const x of [125, 580, 900]) {
      const glow = ctx.createRadialGradient(x, 170, 3, x, 170, 100);
      glow.addColorStop(0, '#ffe3a6'); glow.addColorStop(.2, '#b1874b'); glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow; ctx.fillRect(x - 100, 70, 200, 200);
    }
  });
  environment.mapping = THREE.EquirectangularReflectionMapping;
  return { wood, fabric, felt, portrait, mirror, cards, notebook, environment };
}

export type RoomTextures = ReturnType<typeof createRoomTextures>;
