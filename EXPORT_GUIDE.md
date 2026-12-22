# Poradnik Eksportu — „Wrota Nawii: Pieśń Popiołu i Bursztynu”

> **Ważna uwaga o silniku:** Ten projekt **nie jest** napisany w Godot. Jest zbudowany w **TypeScript + HTML5 Canvas 2.5D + Web Audio API + Vite (`vite-plugin-singlefile`)** jako w 100% offline aplikacja, kompilowana do pojedynczego pliku `dist/index.html` (**9.04 MB** ze wszystkimi grafikami, 12 utworami MP3, 424 nagraniami głosowymi i 9 narracjami).
>
> Dzięki temu można go wyeksportować na **Windows, Linux, macOS, Android i Steam** **bez przepisywania gry** — używając **Tauri 2** (desktop + Steam) oraz **Capacitor** (Android). Na końcu tego pliku znajdziesz też krótką sekcję o ewentualnym przeniesieniu zasobów do **Godot 4**.

---

## 0. Wspólny krok przed każdym eksportem

```bash
npm install
npm run release   # wykonuje: tsc --noEmit && vitest run && vite build
```

Po zakończeniu gotowy, w 100% offline build znajduje się w katalogu **`dist/`** (`dist/index.html`).

Wymagania dla pakowania desktopowego (**Tauri 2** — Windows, Linux, macOS, Steam):
- **Node.js 20+**
- **Rust (`rustup`)**: https://rustup.rs/
- **CLI Tauri 2**:
  ```bash
  npm install -D @tauri-apps/cli
  npx tauri init
  ```
  Podczas `npx tauri init` podaj:
  - *Where are your web assets located?* → **`../dist`**
  - *What is the url of your dev server?* → **`http://localhost:5173`**
  - *What is your frontend dev command?* → **`npm run dev`**
  - *What is your frontend build command?* → **`npm run build`**

Przykładowa konfiguracja **`src-tauri/tauri.conf.json`** (najważniejsze pola):

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Wrota Nawii",
  "version": "1.0.0",
  "identifier": "pl.wrotanawii.game",
  "build": {
    "beforeDevCommand": "npm run dev",
    "devUrl": "http://localhost:5173",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "title": "Wrota Nawii: Pieśń Popiołu i Bursztynu",
        "width": 1280,
        "height": 720,
        "minWidth": 960,
        "minHeight": 540,
        "resizable": true,
        "fullscreen": false
      }
    ]
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.icns",
      "icons/icon.ico"
    ]
  }
}
```

Generowanie wszystkich ikon (`.ico`, `.icns`, PNG) z jednej grafiki `1024×1024`:
```bash
npx tauri icon assets/icon-1024.png
```

---

## 1. Windows (`.exe` / `.msi` / NSIS)

### Budowanie przez Tauri 2 (na Windows)
1. Zainstaluj **Microsoft C++ Build Tools** (workload *Desktop development with C++*) oraz **WebView2 Runtime** (wbudowany w Windows 10/11).
2. Zbuduj release:
   ```bash
   npx tauri build
   ```
3. Gotowe pliki wyjściowe:
   - `src-tauri/target/release/wrota-nawii.exe` (plik przenośny / pod Steam!)
   - `src-tauri/target/release/bundle/msi/Wrota Nawii_1.0.0_x64_en-US.msi`
   - `src-tauri/target/release/bundle/nsis/Wrota Nawii_1.0.0_x64-setup.exe`

> **Alternatywa (cross-compile / Electron):** Jeśli wolisz budować z macOS bez maszyny Windows, użyj **Electron** + `electron-builder` (`npx electron-builder --win --x64`) albo GitHub Actions (`windows-latest`).

### Podpisywanie kodu (opcjonalnie, zalecane poza Steam)
- Kup certyfikat EV/OV Code Signing lub użyj **Azure Trusted Signing** i podpisz `.exe`/`.msi` narzędziem `signtool.exe`. Na Steam nie jest to obowiązkowe, ale eliminuje ostrzeżenie SmartScreen przy dystrybucji bezpośredniej.

---

## 2. Linux (`AppImage`, `.deb`, SteamOS / Steam Deck)

1. Zainstaluj zależności systemowe (Ubuntu / Debian / SteamOS Dev):
   ```bash
   sudo apt update
   sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file \
     libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
   ```
2. Zbuduj paczkę:
   ```bash
   npx tauri build
   ```
3. Gotowe artefakty:
   - `src-tauri/target/release/bundle/appimage/Wrota Nawii_1.0.0_amd64.AppImage`
   - `src-tauri/target/release/bundle/deb/Wrota Nawii_1.0.0_amd64.deb`
   - `src-tauri/target/release/wrota-nawii` (surowa binarka pod **SteamPipe** — pamiętaj o `chmod +x`)

### Wskazówki dla Steam Deck / SteamOS
- Domyślna rozdzielczość Steam Decka to **1280×800** (nasz Canvas i responsywny HUD skalują się płynnie z DPR do 2×).
- W Steamworks → *Steam Input* przypisz podstawowy szablon **Web Browser / Keyboard+Mouse** (lewy drążek: kamera `WASD`, prawy trackpad: mysz, `A`: LPM, `X`: PPM, `Start`: `Spacja` pauza, `Select`: `M` Mapa Świata).

---

## 3. macOS (`.app` / `.dmg` — Apple Silicon + Intel)

1. Zainstaluj Xcode Command Line Tools:
   ```bash
   xcode-select --install
   rustup target add aarch64-apple-darwin x86_64-apple-darwin
   ```
2. Zbuduj uniwersalną aplikację (M1–M4 + Intel):
   ```bash
   npx tauri build --target universal-apple-darwin
   ```
3. Gotowe artefakty:
   - `src-tauri/target/universal-apple-darwin/release/bundle/macos/Wrota Nawii.app`
   - `src-tauri/target/universal-apple-darwin/release/bundle/dmg/Wrota Nawii_1.0.0_universal.dmg`

### Podpisywanie i notarializacja (poza lokalnym użyciem)
```bash
# Wymaga płatnego konta Apple Developer Program ($99/rok)
export APPLE_SIGNING_IDENTITY="Developer ID Application: Twoja Nazwa (TEAMID)"
npx tauri build --target universal-apple-darwin

xcrun notarytool submit "src-tauri/target/universal-apple-darwin/release/bundle/dmg/Wrota Nawii_1.0.0_universal.dmg" \
  --apple-id "twoj@email.pl" --team-id "TEAMID" --password "app-specific-password" --wait
xcrun stapler staple "src-tauri/target/universal-apple-darwin/release/bundle/dmg/Wrota Nawii_1.0.0_universal.dmg"
```

---

## 4. Android (`.apk` / `.aab` — Google Play)

Używamy **Capacitor** (najlżejszy mostek dla aplikacji HTML5/Canvas + Web Audio API).

1. Instalacja i inicjalizacja:
   ```bash
   npm install @capacitor/core @capacitor/android
   npm install -D @capacitor/cli
   npx cap init "Wrota Nawii" "pl.wrotanawii.game" --web-dir=dist
   npx cap add android
   ```
2. Przykładowy **`capacitor.config.ts`**:
   ```ts
   import type { CapacitorConfig } from '@capacitor/cli';

   const config: CapacitorConfig = {
     appId: 'pl.wrotanawii.game',
     appName: 'Wrota Nawii',
     webDir: 'dist',
     android: {
       backgroundColor: '#0d0907',
     },
   };
   export default config;
   ```
3. W `android/app/src/main/AndroidManifest.xml` wymuś orientację poziomą (`landscape`) na głównej `<activity>`:
   ```xml
   android:screenOrientation="sensorLandscape"
   ```
4. Synchronizacja buildu i otwarcie Android Studio:
   ```bash
   npm run release
   npx cap sync android
   npx cap open android
   ```
5. Generowanie `.aab` do Google Play:
   - Utwórz klucz podpisywania (`keytool -genkey -v -keystore wrota-nawii.jks -keyalg RSA -keysize 2048 -validity 10000 -alias wrotanawii`).
   - W Android Studio: *Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)*.
   - Wgraj `.aab` w **Google Play Console** (testy wewnętrzne → produkcja).
6. **Uwaga dot. sterowania dotykowego:** przed wydaniem na telefony dodaj przycisk *„Tryb PPM (ruch / menu)”* dla krótkiego/długiego dotknięcia (ponieważ na ekranie dotykowym nie ma prawego przycisku myszy).

---

## 5. Steam Sklep (Steamworks + SteamPipe + Achievements + Cloud)

### 5.1. Wymagania formalne
1. Zarejestruj konto w **Steamworks Partner** (`https://partner.steamgames.com/`), opłać jednorazową opłatę **Steam Direct** (~100 USD za tytuł).
2. Otrzymasz swój unikalny **`AppID`** (np. `480` do testów Spacewar, lub własny np. `3123450`).
3. W Steamworks → *Steamworks Settings → Depots* utwórz **3 depoty**:
   - Depot Windows (np. `3123451`, OS: Windows 64-bit)
   - Depot Linux (np. `3123452`, OS: Linux 64-bit)
   - Depot macOS (np. `3123453`, OS: macOS)

### 5.2. Struktura plików do uploadu (`steam_upload/`)
```
steam_upload/
├── content_win/      # wrota-nawii.exe (+ WebView2Loader.dll jeśli obecny)
├── content_linux/    # wrota-nawii (chmod +x)
├── content_mac/      # Wrota Nawii.app/
└── scripts/
    ├── app_build.vdf
    ├── depot_build_win.vdf
    ├── depot_build_linux.vdf
    └── depot_build_mac.vdf
```

**`steam_upload/scripts/app_build.vdf`:**
```vdf
"appbuild"
{
  "appid" "TWOJ_APPID"
  "desc" "Wrota Nawii v1.0.0 — pierwsza wersja offline"
  "buildoutput" "../output/"
  "contentroot" "../"
  "setlive" "default"
  "preview" "0"
  "depots"
  {
    "DEPOT_WIN_ID"   "depot_build_win.vdf"
    "DEPOT_LINUX_ID" "depot_build_linux.vdf"
    "DEPOT_MAC_ID"   "depot_build_mac.vdf"
  }
}
```

**`steam_upload/scripts/depot_build_win.vdf`:**
```vdf
"DepotBuildConfig"
{
  "DepotID" "DEPOT_WIN_ID"
  "ContentRoot" "../content_win/"
  "FileMapping"
  {
    "LocalPath" "*"
    "DepotPath" "."
    "recursive" "1"
  }
  "FileExclusion" "*.pdb"
}
```
*(Analogicznie dla `depot_build_linux.vdf` oraz `depot_build_mac.vdf`, zmieniając `DepotID` i `ContentRoot`.)*

### 5.3. Upload przez SteamPipe (`steamcmd`)
```bash
steamcmd +login TWOJ_LOGIN_STEAMWORKS +run_app_build "$(pwd)/steam_upload/scripts/app_build.vdf" +quit
```
Po uploadzie w Steamworks → *Installation → General Installation* ustaw opcje uruchamiania:
- Windows: `wrota-nawii.exe`
- Linux: `./wrota-nawii`
- macOS: `Wrota Nawii.app`

### 5.4. Integracja Steamworks SDK (Osiągnięcia i Zapis w Chmurze)
- Nasze **16 dokonań** znajduje się w `src/data/achievements.ts` (stałe ID: `ach_first_blood`, `ach_boss_slayer`, `ach_crafter`, `ach_disarm`, `ach_runes`, `ach_forest_friend`, `ach_water_keeper`, `ach_baltic`, `ach_royal_amber`, `ach_combo`, `ach_scholar`, `ach_defender`, `ach_vault_prince`, `ach_strzyga_lair`, `ach_aesti_pact`, `ach_master_smith`).
- Utwórz w Steamworks dokładnie te same API Names i połącz z **Tauri** (`steamworks` crate / `tauri-plugin-steam`) lub **Electron** (`steamworks.js`), wywołując `unlockAchievement(id)` w `GameEngine.unlockAchievement(id)`.
- **Steam Cloud (Auto-Cloud):** włącz w Steamworks → *Steam Cloud* synchronizację katalogu danych aplikacji Tauri (lub eksportuj zapisy z `localStorage` do plików JSON w folderze `app_data_dir/saves/` i synchronizuj `*.json`).

### 5.5. Wymagane grafiki do strony sklepowej Steam (dokładne wymiary)
| Zasób | Rozmiar (px) | Format |
|---|---:|---|
| Header Capsule | `920 × 430` | PNG / JPG |
| Small Capsule | `462 × 174` | PNG / JPG |
| Main Capsule | `1232 × 706` | PNG / JPG |
| Vertical Capsule | `748 × 896` | PNG / JPG |
| Library Capsule | `600 × 900` | PNG |
| Library Hero | `3840 × 1240` | PNG |
| Library Logo | `1280 × 720` (transparent) | PNG |
| Zrzuty ekranu (min. 5) | `1920 × 1080` (16:9) | PNG / JPG |
| Ikony 16 osiągnięć | `256 × 256` (kolor + szare) | PNG |

### 5.6. Checklista przed premierą na Steam
- [ ] Strona sklepu opublikowana co najmniej **14 dni** przed premierą (*Coming Soon*).
- [ ] Wypełniony kwestionariusz wiekowy i lista języków (**Polski: Interfejs + Napisy + Pełny dźwięk**).
- [ ] Przetestowane wszystkie 3 platformy (lub zaznaczone tylko te, na których build został faktycznie sprawdzony).
- [ ] Sprawdzona opcja *Offline Mode* (nasza gra działa w 100% bez internetu!).
- [ ] Zbudowana finalna paczka z `npm run release`.

---

## 6. Jeśli kiedyś zechcesz przenieść projekt do Godot 4

Jeśli w przyszłości zdecydujesz się przepisać silnik z TypeScript/Canvas na **Godot 4**, możesz bezpośrednio przenieść **wszystkie gotowe zasoby i dane**:
- Muzyka: `src/assets/audio/music_*.mp3` (12 pętli stereo).
- Głosy i narrator: `src/assets/voice/voice_*.mp3` + znaczniki czasu z `voiceManifest.ts` i `narratorManifest.ts`.
- Grafika: `src/assets/gfx/title_bg.webp`, `tile_atlas.webp`, `paper_grain.webp`.
- Dane fabularne, questy, dialogi, przedmioty, bestiariusz, zestawy i receptury: pliki `src/data/*.ts` (łatwo wyeksportować je do `.json` przez `esbuild` + `node`, dokładnie tak jak robi to `tools/audio/generate_voices.py`).
- W Godot 4 eksport na Windows / Linux / macOS / Android odbywa się wtedy z *Project → Export*, a do Steama używa się rozszerzenia **GodotSteam** oraz tych samych plików VDF z sekcji 5.2.
