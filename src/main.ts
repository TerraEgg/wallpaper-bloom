import {
  detectApproximateLocation,
  detectSystemTimezone,
  fetchWeather,
  getLocalTimeInfo,
  searchLocations,
} from './api';
import { WeatherScene } from './art';
import { drawGuideRabbit } from './rabbit';
import './style.css';
import type { GeoSuggestion, SavedLocation, WeatherData } from './types';

const STORAGE_KEY = 'weather-rabbit-location-v1';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const hud = document.getElementById('hud')!;
const hudTemp = document.getElementById('hud-temp')!;
const hudLocation = document.getElementById('hud-location')!;
const hudDesc = document.getElementById('hud-desc')!;
const hudTime = document.getElementById('hud-time')!;
const changeLocationBtn = document.getElementById('change-location-btn')!;

const onboarding = document.getElementById('onboarding')!;
const closeModalBtn = document.getElementById('close-modal-btn') as HTMLButtonElement;
const guideCanvas = document.getElementById('guide-rabbit') as HTMLCanvasElement;
const guideCtx = guideCanvas.getContext('2d')!;
const guideSpeech = document.getElementById('guide-speech')!;
const locationInput = document.getElementById('location-input') as HTMLInputElement;
const suggestionsEl = document.getElementById('suggestions')!;
const confirmBtn = document.getElementById('confirm-btn') as HTMLButtonElement;

const scene = new WeatherScene();

let activeLocation: SavedLocation | null = loadSavedLocation();
let pendingLocation: SavedLocation | null = null;
let currentWeather: WeatherData = {
  temperatureC: 20,
  apparentC: 20,
  humidity: 50,
  windKmh: 8,
  weatherCode: 1,
  kind: 'partly-cloudy',
  description: 'Partly cloudy',
  isDay: true,
};
let searchTimer: number | undefined;
let hasTypedInModal = false;

let rabbitXRatio = 0.5;
let rabbitY = window.innerHeight * 0.74;
let rabbitVx = 0;
let rabbitVy = 0;
let smoothVx = 0;
let rabbitSquash = 0;
let isDraggingRabbit = false;
let dragOffsetX = 0;
let dragOffsetY = 0;
let lastPointerX = 0;
let lastPointerY = 0;
let lastPointerTime = 0;

function loadSavedLocation(): SavedLocation | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedLocation) : null;
  } catch {
    return null;
  }
}

function saveLocation(loc: SavedLocation): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
}

function resizeCanvas(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function openOnboarding(): void {
  hasTypedInModal = false;
  pendingLocation = activeLocation;
  locationInput.value = activeLocation ? activeLocation.label : '';
  confirmBtn.disabled = !pendingLocation;
  suggestionsEl.innerHTML = '';
  suggestionsEl.classList.add('hidden');
  guideSpeech.textContent = activeLocation
    ? `We're in ${activeLocation.name}! Want to go somewhere else?`
    : "Hi! I'm Pip. Please confirm that that is your location below!";
  closeModalBtn.classList.toggle('hidden', !activeLocation);
  onboarding.classList.remove('hidden');
  locationInput.focus();

  if (!activeLocation) {
    void detectApproximateLocation().then((detected) => {
               if (!detected || hasTypedInModal || onboarding.classList.contains('hidden')) return;
      pendingLocation = detected;
      locationInput.value = detected.label;
      confirmBtn.disabled = false;
      guideSpeech.textContent = `Looks like you're near ${detected.name}! Confirm or type another city.`;
    });
}
}

function closeOnboarding(): void {
  onboarding.classList.add('hidden');
  hud.classList.remove('hidden');
}

function renderSuggestions(items: GeoSuggestion[]): void {
  suggestionsEl.innerHTML = '';
  if (items.length === 0) {
    suggestionsEl.classList.add('hidden');
    return;
  }

  for (const item of items) {
    const label = [item.name, item.admin1, item.country].filter(Boolean).join(', ');
    const li = document.createElement('li');
    li.textContent = label;
    li.addEventListener('click', () => {
               pendingLocation = {
        name: item.name,
        label,
        latitude: item.latitude,
        longitude: item.longitude,
        timezone: item.timezone || detectSystemTimezone(),
               };
      locationInput.value = label;
      suggestionsEl.classList.add('hidden');
      confirmBtn.disabled = false;
      guideSpeech.textContent = `Ooh, ${item.name}! Click below and lets peek outside!`;
            });
    suggestionsEl.appendChild(li);
        }
  suggestionsEl.classList.remove('hidden');
    }

async function refreshWeather(): Promise<void> {
  if (!activeLocation) return;
  try {
    currentWeather = await fetchWeather(
      activeLocation.latitude,
      activeLocation.longitude,
      activeLocation.timezone
    );
    hudTemp.textContent = `${currentWeather.temperatureC}°`;
    hudLocation.textContent = activeLocation.name;
    hudDesc.textContent = currentWeather.description;
} catch {
    hudDesc.textContent = 'Unable to refresh weather';
}
}

locationInput.addEventListener('input', () => {
       hasTypedInModal = true;
  pendingLocation = null;
  confirmBtn.disabled = true;
  const q = locationInput.value.trim();

  if (q.length < 2) {
    suggestionsEl.classList.add('hidden');
    guideSpeech.textContent = 'Type at least 2 letters so I can find your city!';
    return;
  }

  const displayQuery = q.length > 18 ? `${q.slice(0, 18)}...` : q;
  guideSpeech.textContent = `Searching for "${displayQuery}"...`;
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(async () => {
         const results = await searchLocations(q);
    renderSuggestions(results);
    if (results.length === 0) {
      guideSpeech.textContent = "Hmm, I couldn't spot that place. Try a different spelling!";
    }
}, 260);
});

confirmBtn.addEventListener('click', async () => {
       if (!pendingLocation) return;
  activeLocation = pendingLocation;
  saveLocation(activeLocation);
  closeOnboarding();
  await refreshWeather();
});

changeLocationBtn.addEventListener('click', () => {
       openOnboarding();
});

closeModalBtn.addEventListener('click', () => {
       if (activeLocation) closeOnboarding();
});

window.addEventListener('keydown', (e) => {
       if (e.key === 'Escape' && activeLocation && !onboarding.classList.contains('hidden')) {
    closeOnboarding();
       }
    });

window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function getRabbitHitRadius(): number {
  const scale = Math.max(0.85, Math.min(1.4, Math.min(window.innerWidth, window.innerHeight) / 680));
  return 58 * scale;
}

function isNearRabbit(px: number, py: number): boolean {
  const rx = rabbitXRatio * window.innerWidth;
  const dx = px - rx;
  const dy = py - rabbitY;
  const r = getRabbitHitRadius();
  return dx * dx + dy * dy <= r * r;
}

canvas.addEventListener('pointerdown', (e) => {
       if (!onboarding.classList.contains('hidden')) return;
  if (!isNearRabbit(e.clientX, e.clientY)) return;

  isDraggingRabbit = true;
  const rx = rabbitXRatio * window.innerWidth;
  dragOffsetX = rx - e.clientX;
  dragOffsetY = rabbitY - e.clientY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  lastPointerTime = performance.now();
  rabbitVx = 0;
  rabbitVy = 0;
  rabbitSquash = -0.18;
  canvas.style.cursor = 'grabbing';
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
       if (!isDraggingRabbit) {
    canvas.style.cursor =
      onboarding.classList.contains('hidden') && isNearRabbit(e.clientX, e.clientY)
        ? 'grab'
        : 'default';
    return;
       }

  const now = performance.now();
  const dtMove = Math.max(0.016, (now - lastPointerTime) / 1000);
  const newX = Math.max(40, Math.min(window.innerWidth - 40, e.clientX + dragOffsetX));
  const newY = Math.max(60, Math.min(window.innerHeight - 40, e.clientY + dragOffsetY));

  const rawVx = (e.clientX - lastPointerX) / dtMove;
  const rawVy = (e.clientY - lastPointerY) / dtMove;
  rabbitVx = Math.max(-1600, Math.min(1600, rawVx));
  rabbitVy = Math.max(-1600, Math.min(1600, rawVy));
  rabbitXRatio = newX / window.innerWidth;
  rabbitY = newY;

  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  lastPointerTime = now;
    });

function releaseRabbit(e: PointerEvent): void {
  if (!isDraggingRabbit) return;
  isDraggingRabbit = false;
  canvas.style.cursor = isNearRabbit(e.clientX, e.clientY) ? 'grab' : 'default';
  if (canvas.hasPointerCapture(e.pointerId)) {
    canvas.releasePointerCapture(e.pointerId);
  }
}

canvas.addEventListener('pointerup', releaseRabbit);
canvas.addEventListener('pointercancel', releaseRabbit);

if (activeLocation) {
  closeOnboarding();
  void refreshWeather();
} else {
  openOnboarding();
}

window.setInterval(() => {
       void refreshWeather();
}, 10 * 60 * 1000);

let lastTime = performance.now();
let lastFormattedTime = '';
function loop(now: number): void {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const t = now / 1000;

  const tz = activeLocation?.timezone ?? detectSystemTimezone();
  const timeInfo = getLocalTimeInfo(tz);

  if (activeLocation && timeInfo.formatted !== lastFormattedTime) {
    lastFormattedTime = timeInfo.formatted;
    hudTime.textContent = timeInfo.formatted;
  }

  const groundY = window.innerHeight * 0.74;
  if (!isDraggingRabbit) {

    if (Math.abs(rabbitVx) > 1) {
      const nextX = Math.max(
        40,
        Math.min(window.innerWidth - 40, rabbitXRatio * window.innerWidth + rabbitVx * dt)
      );
      rabbitXRatio = nextX / window.innerWidth;
      rabbitVx *= Math.pow(0.04, dt);
    } else {
      rabbitVx = 0;
    }

    if (rabbitY < groundY || Math.abs(rabbitVy) > 5) {
      rabbitVy += 1900 * dt;
      rabbitY += rabbitVy * dt;
      if (rabbitY >= groundY) {
        rabbitY = groundY;
        if (Math.abs(rabbitVy) > 140) {
          rabbitSquash = Math.min(0.45, Math.abs(rabbitVy) / 1400);
          rabbitVy = -rabbitVy * 0.36;
        } else {
          rabbitVy = 0;
        }
    }
} else {
      rabbitY = groundY;
}
}

  const targetVx = isDraggingRabbit ? rabbitVx : 0;
  smoothVx += (targetVx - smoothVx) * Math.min(1, dt * 14);
  if (isDraggingRabbit) {

    rabbitVx *= Math.pow(0.05, dt);
    rabbitVy *= Math.pow(0.05, dt);
  }
  rabbitSquash *= Math.pow(0.001, dt);

  scene.render(
    ctx,
    window.innerWidth,
    window.innerHeight,
    t,
    dt,
    currentWeather.kind,
    timeInfo.phase,
    timeInfo.hourFloat,
    rabbitXRatio * window.innerWidth,
    rabbitY,
    {
      isDragging: isDraggingRabbit,
      vx: smoothVx,
      squash: rabbitSquash,
      temperatureC: currentWeather.temperatureC,
    }
);

  if (!onboarding.classList.contains('hidden')) {
    drawGuideRabbit(guideCtx, guideCanvas.width, guideCanvas.height, t);
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);