import './styles/main.css';
import { GameEngine } from './engine/GameEngine';
import { getLatestSaveKey, loadGame } from './engine/SaveSystem';
import { CharGenScreen } from './ui/CharGenScreen';
import { HudController } from './ui/HudController';
import { ModalManager } from './ui/ModalManager';
import { PreloaderScreen } from './ui/PreloaderScreen';
import { TitleScreen } from './ui/TitleScreen';

function bootstrap(): void {
  const preloaderEl = document.querySelector('#preloader-screen') as HTMLElement;
  const titleEl = document.querySelector('#title-screen') as HTMLElement;
  const chargenEl = document.querySelector('#chargen-screen') as HTMLElement;
  const gameEl = document.querySelector('#game-screen') as HTMLElement;
  const hudEl = document.querySelector('#hud-overlay') as HTMLElement;
  const canvas = document.querySelector('#game-canvas') as HTMLCanvasElement;

  let hud: HudController;
  let modals: ModalManager;
  let titleScreen: TitleScreen;
  let chargenScreen: CharGenScreen;

  const engine = new GameEngine(canvas, {
    onHudUpdate: () => hud?.render(),
    onOpenDialogue: (npc, dialogueId, nodeId) => modals.openDialogue(npc, dialogueId, nodeId),
    onCloseDialogue: () => modals.closeDialogue(),
    onOpenShop: (npcId) => modals.openShop(npcId),
    onOpenEpilogue: (endingId) => modals.openEpilogue(endingId),
    onToast: (msg) => hud?.showToast(msg),
    onOpenPanel: (tab) => modals.openPanel(tab),
    onOpenChapter: (chapterId) => modals.openChapterCard(chapterId),
    onOpenZoneIntro: (zoneId) => modals.openZoneLoreCard(zoneId, true),
    onZoneTransition: (name, subtitle) => hud?.showZoneTransition(name, subtitle),
    onHoverChange: (target) => hud?.setHoverTarget(target),
    onContextMenu: (x, y, title, actions) => hud?.showContextMenu(x, y, title, actions),
    onCloseContextMenu: () => hud?.hideContextMenu(),
  });

  const returnToTitle = () => {
    engine.stopLoop();
    engine.state = null;
    gameEl.classList.add('hidden');
    chargenEl.classList.add('hidden');
    engine.audio.setTheme('title');
    titleScreen.show();
  };

  hud = new HudController(hudEl, engine, (tab) => modals.openPanel(tab));
  modals = new ModalManager(engine, returnToTitle);

  chargenScreen = new CharGenScreen(
    chargenEl,
    (res) => {
      chargenScreen.hide();
      titleScreen.hide();
      gameEl.classList.remove('hidden');
      engine.resize();
      engine.startNewGame(res);
    },
    () => {
      chargenScreen.hide();
      titleScreen.show();
    },
    (kind) => {
      engine.audio.unlock();
      engine.audio.playUiSfx(kind);
    },
  );

  // Odblokuj relaksującą muzykę tytułową przy pierwszej dowolnej interakcji
  const unlockOnce = () => {
    engine.audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  titleScreen = new TitleScreen(titleEl, {
    onUnlockAudio: () => engine.audio.unlock(),
    onUiSfx: (kind) => engine.audio.playUiSfx(kind),
    onNewGame: () => {
      titleScreen.hide();
      chargenScreen.show();
    },
    onContinue: () => {
      const key = getLatestSaveKey();
      const loaded = key ? loadGame(key) : null;
      if (loaded) {
        titleScreen.hide();
        gameEl.classList.remove('hidden');
        engine.resize();
        engine.loadGameState(loaded);
      } else {
        titleScreen.hide();
        chargenScreen.show();
      }
    },
    onOpenLoad: () => {
      modals.openPanel('menu');
    },
    onOpenStories: () => {
      modals.openPanel('stories');
    },
    onOpenKeybinds: () => {
      modals.openPanel('keybinds');
    },
    onOpenHelp: () => {
      modals.openPanel('help');
    },
  });

  const preloader = new PreloaderScreen(preloaderEl, () => {
    engine.audio.unlock();
    titleScreen.show();
  });
  preloader.start();
}

document.addEventListener('DOMContentLoaded', bootstrap);
