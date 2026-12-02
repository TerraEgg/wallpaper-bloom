# Bloom (aka Weather Rabbit)
Bloom is a wallpaper built in TypeScript and HTML5, it is inspired by Googles Weather Frog. It puts a reactive rabbit on your screen whose mood, outfit, and surroundings shift with the weather and time of day.

## Features
- Time and Weather is requested from Open-Meteo (no api key) and updates the sky depending on what is returned.
- Rabbit reactive to current weather/time. For example if it is sunny, the rabbit will have sunglasses on, if its night they will be sleeping.
- You are able to grab, drag and move around the rabbit with your mouse.
- Hyprland support, at the moment it is built exclusively for Wayland (gtk-layer-shell + WebKit2).

## Running locally
For development:
```bash
npm install
npm run dev
```
For a production build:
```bash
npm run build
```

## Running as a Hyprland wallpaper
This requires the following packages: `python-gobject`, `gtk-layershell`, and `webkit2gtk-4.1`. Install these with pacman.

After starting with `npm run dev` run
```bash
python3 scripts/wallpaper.py
```