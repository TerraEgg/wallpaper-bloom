import type { TimePhase, WeatherKind } from './types';

function roundedEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot = 0
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

export interface RabbitPose {
  isDragging?: boolean;
  vx?: number;
  squash?: number;
  groundY?: number;
  temperatureC?: number;
}

export function drawSceneRabbit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  weather: WeatherKind,
  phase: TimePhase,
  staticPose = false,
  pose: RabbitPose = {}
): void {
  const isDragging = pose.isDragging ?? false;
  const vx = pose.vx ?? 0;
  const squash = pose.squash ?? 0;
  const temperatureC = pose.temperatureC ?? 20;
  const isCold = !staticPose && (weather === 'snow' || temperatureC <= 10);
  const isFreezing = !staticPose && !isDragging && (weather === 'snow' || temperatureC <= 5);
  const shiverX = isFreezing ? Math.sin(t * 28) * 1.1 : 0;

  if (!staticPose) {
    const shadowY = pose.groundY !== undefined ? pose.groundY : y + 42 * scale;
    const heightAboveGround = Math.max(0, shadowY - (y + 42 * scale));
    const shadowScale = Math.max(0.35, 1 - heightAboveGround / 320);
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.18 * shadowScale})`;
    roundedEllipse(ctx, x, shadowY, 34 * scale * shadowScale, 9 * scale * shadowScale);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x + shiverX, y);

  const tilt = isDragging ? Math.max(-0.28, Math.min(0.28, vx * 0.00035)) : 0;
  ctx.rotate(tilt);
  const sx = scale * (1 + squash * 0.25);
  const sy = scale * (1 - squash * 0.22);
  ctx.scale(sx, sy);

  const breath = staticPose || isDragging ? 0 : Math.sin(t * 2.2) * 1.5;
  const earDrag = isDragging
    ? Math.max(-0.32, Math.min(0.32, -vx * 0.00025))
    : 0;
  const earWiggle = isDragging ? Math.sin(t * 10) * 0.06 : Math.sin(t * 1.7) * 0.06;
  const isBlinking = !isDragging && Math.sin(t * 0.9) > 0.96;
  const isSleepy = !isDragging && phase === 'night' && weather !== 'thunder';
  const pawKick = isDragging ? Math.sin(t * 14) * 3.5 : 0;

  ctx.fillStyle = '#f8f5f0';
  roundedEllipse(ctx, -28, 22 + breath * 0.4, 11, 11);
  ctx.fill();

  ctx.save();
  ctx.translate(-10, -34 + breath);
  ctx.rotate(-0.22 + earWiggle + earDrag);
  ctx.fillStyle = '#eee8df';
  roundedEllipse(ctx, 0, -24, 9, 26);
  ctx.fill();
  ctx.fillStyle = '#f4b6c2';
  roundedEllipse(ctx, 0, -24, 4.5, 17);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(10, -34 + breath);
  ctx.rotate(0.18 - earWiggle + earDrag);
  ctx.fillStyle = '#ffffff';
  roundedEllipse(ctx, 0, -25, 9.5, 27);
  ctx.fill();
  ctx.fillStyle = '#f7c1cc';
  roundedEllipse(ctx, 0, -25, 4.8, 18);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  roundedEllipse(ctx, 0, 14 + breath * 0.5, 27, 30);
  ctx.fill();

  ctx.fillStyle = '#f5efe6';
  roundedEllipse(ctx, 2, 18 + breath * 0.5, 16, 19);
  ctx.fill();

  if (isCold) {
    ctx.fillStyle = '#e05a6d';
    roundedEllipse(ctx, 0, -4 + breath * 0.8, 22, 7);
    ctx.fill();
    ctx.fillRect(8, -4 + breath * 0.8, 9, 22);
  }

  ctx.fillStyle = '#ffffff';
  roundedEllipse(ctx, 0, -20 + breath, 24, 21);
  ctx.fill();

  ctx.fillStyle = 'rgba(244, 143, 160, 0.55)';
  roundedEllipse(ctx, -13, -15 + breath, 5, 3.2);
  ctx.fill();
  roundedEllipse(ctx, 13, -15 + breath, 5, 3.2);
  ctx.fill();

  if (weather === 'clear' && phase === 'day') {
    ctx.fillStyle = '#222633';
    ctx.fillRect(-16, -27 + breath, 13, 8);
    ctx.fillRect(3, -27 + breath, 13, 8);
    ctx.fillRect(-3, -25 + breath, 6, 2.5);
  } else if (isBlinking || isSleepy) {
    ctx.strokeStyle = '#2c2f3a';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-9, -22 + breath, 3.5, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(9, -22 + breath, 3.5, 0.1, Math.PI - 0.1);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2c2f3a';
    roundedEllipse(ctx, -9, -23 + breath, 3, 3.6);
    ctx.fill();
    roundedEllipse(ctx, 9, -23 + breath, 3, 3.6);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    roundedEllipse(ctx, -8, -24.2 + breath, 1.1, 1.1);
    ctx.fill();
    roundedEllipse(ctx, 10, -24.2 + breath, 1.1, 1.1);
    ctx.fill();
  }

  ctx.fillStyle = '#f08ca0';
  roundedEllipse(ctx, 0, -17 + breath, 2.6, 1.9);
  ctx.fill();

  ctx.strokeStyle = '#6c6368';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -15 + breath);
  ctx.quadraticCurveTo(-3, -12 + breath, -5, -14 + breath);
  ctx.moveTo(0, -15 + breath);
  ctx.quadraticCurveTo(3, -12 + breath, 5, -14 + breath);
  ctx.stroke();

  if (isCold) {
    const cycle = (t * 0.45) % 1;
    if (cycle < 0.7) {
      const p = cycle / 0.7;
      const alpha = (1 - p) * 0.5;
      ctx.fillStyle = `rgba(235, 245, 255, ${alpha})`;
      roundedEllipse(ctx, 10 + p * 18, -14 + breath - p * 12, 4 + p * 7, 3 + p * 5);
      ctx.fill();
    }
  }

  ctx.fillStyle = '#ffffff';
  roundedEllipse(ctx, -13, isDragging ? 42 + pawKick : 38, 9, isDragging ? 7 : 5.5);
  ctx.fill();
  roundedEllipse(ctx, 13, isDragging ? 42 - pawKick : 38, 9, isDragging ? 7 : 5.5);
  ctx.fill();

  if (weather === 'rain' || weather === 'thunder') {
    ctx.save();
    ctx.translate(22, -6 + breath * 0.5);

    ctx.strokeStyle = '#6f4e37';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, -48);
    ctx.stroke();

    ctx.fillStyle = weather === 'thunder' ? '#5865f2' : '#f26b5b';
    ctx.beginPath();
    ctx.arc(0, -46, 36, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawGuideRabbit(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number
): void {
  ctx.clearRect(0, 0, width, height);
  drawSceneRabbit(ctx, width / 2, height * 0.62, 0.72, t, 'partly-cloudy', 'day', true);
}
