import * as THREE from 'three';

function canvasTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createSculptureTextures() {
  const environment = canvasTexture(1024, 512, context => {
    const light = context.createLinearGradient(0, 0, 0, 512);
    light.addColorStop(0, '#faf6e9');
    light.addColorStop(.5, '#c7c9b6');
    light.addColorStop(1, '#666e5c');
    context.fillStyle = light;
    context.fillRect(0, 0, 1024, 512);
    context.fillStyle = '#fffdf4';
    context.fillRect(120, 30, 120, 310);
    context.fillRect(650, 50, 180, 270);
    context.fillStyle = '#323a2c';
    context.fillRect(290, 0, 70, 512);
    context.fillRect(900, 80, 85, 340);
  });
  environment.mapping = THREE.EquirectangularReflectionMapping;

  const card = (suit: string, accent: string, rank: string) => canvasTexture(384, 544, context => {
    context.fillStyle = '#f3f0e2';
    context.fillRect(0, 0, 384, 544);
    context.strokeStyle = '#b9baa8';
    context.lineWidth = 2;
    context.strokeRect(19, 19, 346, 506);
    context.fillStyle = accent;
    context.font = '48px Georgia, serif';
    context.fillText(rank, 37, 76);
    context.font = '43px Georgia, serif';
    context.fillText(suit, 34, 125);
    context.textAlign = 'center';
    context.font = '150px Georgia, serif';
    context.fillText(suit, 192, 326);
    context.save();
    context.translate(384, 544);
    context.rotate(Math.PI);
    context.textAlign = 'left';
    context.font = '48px Georgia, serif';
    context.fillText(rank, 37, 76);
    context.font = '43px Georgia, serif';
    context.fillText(suit, 34, 125);
    context.restore();
    context.fillStyle = '#767c67';
    context.font = '10px monospace';
    context.textAlign = 'center';
    context.fillText('A STUDY OF THE NEXT MOVE', 192, 476);
  });

  return { environment, spade: card('♠', '#30382a', 'A'), diamond: card('♦', '#744456', '9') };
}

export function createKnightProfile() {
  const shape = new THREE.Shape();
  shape.moveTo(-.71, .42);
  shape.lineTo(.64, .42);
  shape.bezierCurveTo(.55, .79, .52, 1.04, .58, 1.43);
  shape.bezierCurveTo(.72, 2.06, .42, 2.66, -.03, 2.84);
  shape.lineTo(-.34, 2.83);
  shape.lineTo(-.58, 3.13);
  shape.lineTo(-.66, 2.71);
  shape.bezierCurveTo(-.77, 2.54, -.93, 2.35, -1.12, 2.18);
  shape.lineTo(-1.24, 1.94);
  shape.quadraticCurveTo(-1.26, 1.84, -1.13, 1.78);
  shape.lineTo(-.84, 1.69);
  shape.quadraticCurveTo(-.71, 1.67, -.6, 1.77);
  shape.lineTo(-.28, 2.02);
  shape.bezierCurveTo(-.1, 1.74, -.15, 1.4, -.36, 1.1);
  shape.bezierCurveTo(-.58, .84, -.66, .69, -.71, .42);
  return shape;
}

export function createManeProfile() {
  const shape = new THREE.Shape();
  shape.moveTo(.13, 2.77);
  shape.bezierCurveTo(.51, 2.54, .76, 2.09, .6, 1.45);
  shape.lineTo(.46, 1.58);
  shape.lineTo(.56, 1.77);
  shape.lineTo(.42, 1.9);
  shape.lineTo(.51, 2.08);
  shape.lineTo(.35, 2.2);
  shape.lineTo(.38, 2.4);
  shape.lineTo(.19, 2.47);
  shape.lineTo(.13, 2.77);
  return shape;
}
