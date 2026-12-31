# Surya Run

**Created by Surya Studios**

A fast, mobile-first **Temple Run-style endless runner** available as both a **Website (PWA)** and an **installable Android APK**.

## Play & Download
- **Website (GitHub Pages):** `https://kr1243576-jpg.github.io/ek-temple-run-jaisa-game/`
- **Android APK (Direct Download):** `https://github.com/kr1243576-jpg/ek-temple-run-jaisa-game/releases/latest/download/SuryaRun.apk`

> Note: Enable **Public** visibility + **GitHub Pages** (branch `main`, folder `/`) in Settings to activate both the live website URL and the automatic GitHub Actions APK release.

## Features (v2 — Real Three.js 3D!)
- **Real WebGL 3D Engine (`three.min.js`)**: Perspective 3D camera with dynamic FOV warp, lane banking, running bob, and impact shake.
- **Procedural PBR Stone Textures**: Weathered sandstone road, carved mortar blocks, moss crevices, bump mapping, wood logs & glowing lava.
- **Dynamic Lighting, Shadows & God Rays**: Real-time soft shadows (`PCFSoftShadowMap`), flickering wall torch point lights, volumetric sun shafts, and exponential atmospheric fog (`FogExp2`).
- **4 Dynamic Biomes**: Seamlessly transitions from **Dawn → Sunset → Torch-Lit Night → Lava Sanctum** as you run!
- **Articulated 3D Runner & Chasing Demon**: Animated limbs, flowing bandana, dust puffs, shield bubble, and a roaring Shadow Demon guardian with glowing ember eyes right behind you!
- **3-Lane Action & Power-Ups**: Jump logs/fire pits, slide under spiked stone arches, grab spinning metallic coins, **Shield**, and **Magnet**.
- **Background Jungle Music**: Procedural Web Audio tribal drums, congas, shaker groove & bamboo marimba melody (`🎵` toggle).
- **Coin Shop & 6 Skins**: Spend gold coins to unlock **Explorer**, **Shadow Ninja**, **Jungle Ranger**, **Sun Pharaoh**, **Lava Runner**, and **Jade Spirit** with glowing auras & particle trails.
- **Power-Ups**: **Shield** (absorbs 1 hit) and **Magnet** (pulls coins from all lanes).
- **Installable PWA**: Works offline and installs to your Home Screen like a native app.
- **Automatic APK Builds**: `.github/workflows/build-apk.yml` wraps the web app via Capacitor and publishes `SuryaRun.apk` to GitHub Releases.

## Controls
| Action | Mobile | Keyboard |
| --- | --- | --- |
| Move Left / Right | Swipe Left / Right or `◀` `▶` | `A` / `D` or `←` / `→` |
| Jump | Swipe Up or `▲` | `W` / `↑` / `Space` |
| Slide | Swipe Down or `▼` | `S` / `↓` |
| Pause | `⏸` button | `P` |
| SFX Mute | `🔊` button | `M` |
| Music Toggle | `🎵` button | `N` |
