import { drawSceneRabbit, type RabbitPose } from './rabbit';
import type { TimePhase, WeatherKind } from './types';

interface Particle {
  x: number;
  y: number;
  speed: number;
  size: number;
  drift: number;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

const SKY_PALETTES: Record<TimePhase, [string, string]> = {
  dawn: ['#4a527a', '#f2a68d'],
  day: ['#58a6ff', '#bfe5ff'],
  golden: ['#5d4c86', '#f49b6c'],
  dusk: ['#242b52', '#7e5278'],
  night: ['#0b1026', '#1e2b4d'],
};

const HILL_PALETTES: Record<TimePhase, [string, string]> = {
  dawn: ['#5c7f67', '#436350'],
  day: ['#6db878', '#4f9c60'],
  golden: ['#6d8458', '#4d6140'],
  dusk: ['#354d47', '#263936'],
  night: ['#1f3334', '#162426'],
};

export class WeatherScene {
  private particles: Particle[] = [];
  private clouds: Cloud[] = [];
  private stars: Star[] = [];
  private lightningAlpha = 0;

  private cachedSkyKey = '';
  private cachedSkyGrad: CanvasGradient | null = null;

  constructor() {
    for (let i = 0; i < 140; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.4 + Math.random() * 0.8,
        size: 1 + Math.random() * 2.5,
        drift: (Math.random() - 0.5) * 0.15,
      });
    }

    for (let i = 0; i < 6; i++) {
      this.clouds.push({
        x: Math.random() * 1.2 - 0.1,
        y: 0.1 + Math.random() * 0.28,
        scale: 0.7 + Math.random() * 0.7,
        speed: 0.008 + Math.random() * 0.012,
      });
    }

    for (let i = 0; i < 70; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.65,
        r: 0.8 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    dt: number,
    weather: WeatherKind,
    phase: TimePhase,
    hourFloat: number,
    rabbitX?: number,
    rabbitY?: number,
    rabbitPose?: RabbitPose
  ): void {
    const skyKey = `${phase}:${h}`;
    if (this.cachedSkyKey !== skyKey || !this.cachedSkyGrad) {
      const [topColor, bottomColor] = SKY_PALETTES[phase];
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, topColor);
      grad.addColorStop(1, bottomColor);
      this.cachedSkyGrad = grad;
      this.cachedSkyKey = skyKey;
    }
    ctx.fillStyle = this.cachedSkyGrad;
    ctx.fillRect(0, 0, w, h);

    if (weather === 'thunder' || weather === 'rain' || weather === 'cloudy') {
      ctx.fillStyle =
        weather === 'thunder' ? 'rgba(18, 22, 38, 0.48)' : 'rgba(30, 42, 60, 0.22)';
      ctx.fillRect(0, 0, w, h);
    }

    if (phase === 'night' || phase === 'dusk') {
      const baseAlpha = phase === 'night' ? 0.85 : 0.3;
      for (const s of this.stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(t * 2 + s.phase);
        ctx.fillStyle = `rgba(255, 255, 240, ${baseAlpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.drawCelestial(ctx, w, h, phase, hourFloat, weather);

    if (weather !== 'clear') {
      const count = weather === 'partly-cloudy' ? 3 : this.clouds.length;
      for (let i = 0; i < count; i++) {
        const c = this.clouds[i];
        c.x += c.speed * dt;
        if (c.x > 1.2) c.x = -0.2;
        this.drawCloud(ctx, c.x * w, c.y * h, c.scale, weather, phase);
      }
    }

    this.drawHills(ctx, w, h, weather, phase);

    const rabbitScale = Math.max(0.85, Math.min(1.4, Math.min(w, h) / 680));
    const rx = rabbitX ?? w * 0.5;
    const ry = rabbitY ?? h * 0.74;
    drawSceneRabbit(ctx, rx, ry, rabbitScale, t, weather, phase, false, {
      ...rabbitPose,
      groundY: h * 0.74 + 42 * rabbitScale,
    });

    if (weather === 'rain' || weather === 'thunder') {
      this.drawRain(ctx, w, h, dt);
    } else if (weather === 'snow') {
      this.drawSnow(ctx, w, h, t, dt);
    } else if (weather === 'fog') {
      this.drawFog(ctx, w, h, t);
    }

    if (weather === 'thunder') {
      if (this.lightningAlpha <= 0.01 && Math.random() < 0.006) {
        this.lightningAlpha = 0.75;
      }
      if (this.lightningAlpha > 0) {
        ctx.fillStyle = `rgba(235, 242, 255, ${this.lightningAlpha})`;
        ctx.fillRect(0, 0, w, h);
        this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 2.8);
      }
    }
  }

  private drawCelestial(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    phase: TimePhase,
    hourFloat: number,
    weather: WeatherKind
  ): void {
    if (weather === 'thunder' || weather === 'cloudy') return;

    const isNight = phase === 'night' || phase === 'dusk';

    const progress = isNight
      ? ((hourFloat >= 19 ? hourFloat - 19 : hourFloat + 5) / 11)
      : Math.max(0, Math.min(1, (hourFloat - 5.5) / 13.5));

    const cx = w * (0.15 + progress * 0.7);
    const cy = h * (0.42 - Math.sin(progress * Math.PI) * 0.28);
    const r = Math.min(w, h) * 0.055;

    ctx.save();
    if (isNight) {
      ctx.fillStyle = 'rgba(245, 240, 210, 0.2)';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f6f1d5';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 224, 130, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = phase === 'golden' || phase === 'dawn' ? '#ffb76b' : '#ffe47a';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCloud(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    weather: WeatherKind,
    phase: TimePhase
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (weather === 'thunder') {
      ctx.fillStyle = 'rgba(72, 82, 108, 0.88)';
    } else if (phase === 'night') {
      ctx.fillStyle = 'rgba(130, 148, 185, 0.45)';
    } else if (phase === 'golden' || phase === 'dawn') {
      ctx.fillStyle = 'rgba(255, 225, 210, 0.8)';
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    }

    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.arc(28, -8, 34, 0, Math.PI * 2);
    ctx.arc(62, 0, 26, 0, Math.PI * 2);
    ctx.arc(30, 10, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawHills(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    weather: WeatherKind,
    phase: TimePhase
  ): void {
    const [backHill, frontHill] =
      weather === 'snow'
        ? phase === 'night'
          ? ['#6d8099', '#8ca0ba']
          : ['#cad8e6', '#e4eef7']
        : HILL_PALETTES[phase];

    ctx.fillStyle = backHill;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.3, h * 0.6, w * 0.65, h * 0.72);
    ctx.quadraticCurveTo(w * 0.85, h * 0.78, w, h * 0.69);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = frontHill;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.5, h * 0.68, w, h * 0.8);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  private drawRain(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number): void {
    ctx.strokeStyle = 'rgba(185, 215, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const p of this.particles) {
      p.y += p.speed * dt * 1.1;
      p.x -= 0.08 * dt;
      if (p.y > 1) {
        p.y = -0.05;
        p.x = Math.random();
      }
      if (p.x < 0) p.x = 1;
      const px = p.x * w;
      const py = p.y * h;
      ctx.moveTo(px, py);
      ctx.lineTo(px - 4, py + 14);
    }
    ctx.stroke();
  }

  private drawSnow(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    dt: number
  ): void {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    for (const p of this.particles) {
      p.y += p.speed * dt * 0.14;
      p.x += Math.sin(t + p.y * 8) * 0.03 * dt + p.drift * dt * 0.2;
      if (p.y > 1) {
        p.y = -0.02;
        p.x = Math.random();
      }
      const px = p.x * w;
      const py = p.y * h;
      ctx.moveTo(px + p.size, py);
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  private drawFog(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    for (let i = 0; i < 3; i++) {
      const offset = Math.sin(t * 0.25 + i * 2) * w * 0.04;
      ctx.fillStyle = `rgba(225, 232, 240, ${0.18 - i * 0.03})`;
      ctx.beginPath();
      ctx.ellipse(w * 0.5 + offset, h * (0.62 + i * 0.1), w * 0.65, h * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
