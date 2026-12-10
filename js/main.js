import { createFrontCoverSVG, createWreathSVG } from './artworks.js';
import { WinterAudioController } from './audio.js';
import { GreetingCardController } from './card.js';
import { LetterEditorController } from './editor.js';
import { GalleryController } from './gallery.js';
import { ChristmasTreeScene } from './scene3d.js';
import { THEME_PRESETS, loadLetterSettings } from './state.js';

function showToast(message) {
  const stack = document.getElementById('toast-stack');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  stack.appendChild(toast);
  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    window.setTimeout(() => toast.remove(), 260);
  }, 2600);
}

function applySettingsToDOM(settings) {
  document.getElementById('letter-salutation').textContent = settings.salutation;
  document.getElementById('letter-body').textContent = settings.body;
  document.getElementById('letter-signature').textContent = settings.signature;
  document.getElementById('letter-date').textContent = settings.date;

  const skyTitleEl = document.getElementById('sky-title');
  skyTitleEl.textContent = settings.skyTitle;
  const preset = THEME_PRESETS[settings.theme] || THEME_PRESETS['rose-gold'];
  skyTitleEl.style.color = preset.titleColor;
}

async function bootstrap() {
  let settings = loadLetterSettings();
  applySettingsToDOM(settings);

  // Inject bespoke SVG illustrations into Greeting Card
  document.getElementById('wreath-artwork').innerHTML = createWreathSVG();
  document.getElementById('cover-artwork').innerHTML = createFrontCoverSVG();

  const audio = new WinterAudioController();
  const cardPhaseEl = document.getElementById('card-phase');
  const treePhaseEl = document.getElementById('tree-phase');
  const skyOverlayEl = document.getElementById('sky-overlay');
  const phaseBadgeEl = document.getElementById('phase-badge');

  const btnSound = document.getElementById('btn-sound');
  const btnSleigh = document.getElementById('btn-sleigh');
  const btnScatter = document.getElementById('btn-scatter');
  const btnReplay = document.getElementById('btn-replay');
  const btnPause = document.getElementById('btn-pause');
  const pauseIcon = document.getElementById('pause-icon');
  const pauseLabel = document.getElementById('pause-label');
  const btnBackCard = document.getElementById('btn-back-card');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const fsLabel = document.getElementById('fs-label');

  let treeScene = null;
  let gallery = null;
  let currentPhase = 'card';

  const syncSoundBtn = (playing) => {
    btnSound.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btnSound.classList.toggle('is-active', playing);
  };

  const ensureTreeScene = () => {
    if (treeScene) return treeScene;
    const canvas = document.getElementById('tree-canvas');
    treeScene = new ChristmasTreeScene(canvas, {
      onPhotoClick: (idx) => {
        gallery?.openLightbox(idx);
      },
      onTitleReveal: () => {
        skyOverlayEl.classList.add('is-visible');
      },
      onSleighClick: () => {
        audio.playSleighBells();
        showToast('叮叮当！驯鹿圣诞雪车送上冬日祝福 ✦');
      }
    });
    treeScene.setTheme(settings.theme);
    if (gallery?.photos) {
      treeScene.updatePhotos(gallery.photos);
    }
    return treeScene;
  };

  const enterTreePhase = () => {
    currentPhase = 'tree';
    document.documentElement.dataset.phase = 'tree';
    phaseBadgeEl.textContent = '星河圣诞树';

    cardPhaseEl.classList.remove('is-active');
    treePhaseEl.classList.add('is-active');
    skyOverlayEl.classList.remove('is-visible');

    const scene = ensureTreeScene();
    scene.resize();
    scene.replay();
    scene.start();

    btnScatter.classList.remove('is-active');
    scene.setPaused(false);
    pauseIcon.textContent = '❚❚';
    pauseLabel.textContent = '暂停';

    // User just interacted with the card, so we can softly start the music box
    if (!audio.isPlaying) {
      audio.start().then((ok) => syncSoundBtn(ok));
    }
  };

  const enterCardPhase = () => {
    currentPhase = 'card';
    document.documentElement.dataset.phase = 'card';
    phaseBadgeEl.textContent = '手写信笺';

    treePhaseEl.classList.remove('is-active');
    cardPhaseEl.classList.add('is-active');
    skyOverlayEl.classList.remove('is-visible');

    cardController.openCard();
    if (treeScene) {
      treeScene.stop();
    }
  };

  const cardController = new GreetingCardController({
    onLaunchTree: enterTreePhase
  });

  gallery = new GalleryController({
    onPhotosChanged: (photos) => {
      if (treeScene) {
        treeScene.updatePhotos(photos);
      }
    },
    onToast: showToast
  });
  await gallery.init();

  new LetterEditorController({
    settings,
    audio,
    onSettingsChange: (next) => {
      settings = next;
      applySettingsToDOM(next);
      if (treeScene) {
        treeScene.setTheme(next.theme);
      }
    },
    onToast: showToast
  });

  // Tree HUD Actions
  btnSleigh.addEventListener('click', () => {
    if (!treeScene) return;
    const visible = treeScene.toggleSleigh();
    btnSleigh.classList.toggle('is-active', visible);
    showToast(visible ? '驯鹿圣诞雪车已启程 ✦' : '已隐藏驯鹿圣诞雪车');
  });

  btnScatter.addEventListener('click', () => {
    if (!treeScene) return;
    const scattered = treeScene.toggleScatter();
    btnScatter.classList.toggle('is-active', scattered);
  });

  btnReplay.addEventListener('click', () => {
    if (!treeScene) return;
    skyOverlayEl.classList.remove('is-visible');
    btnScatter.classList.remove('is-active');
    treeScene.replay();
  });

  btnPause.addEventListener('click', () => {
    if (!treeScene) return;
    const nextPaused = !treeScene.isPaused;
    treeScene.setPaused(nextPaused);
    btnPause.classList.toggle('is-active', nextPaused);
    pauseIcon.textContent = nextPaused ? '▶' : '❚❚';
    pauseLabel.textContent = nextPaused ? '继续' : '暂停';
  });

  btnBackCard.addEventListener('click', () => {
    if (currentPhase === 'tree') enterCardPhase();
  });

  btnSound.addEventListener('click', async () => {
    const playing = await audio.toggle();
    syncSoundBtn(playing);
  });

  // Fullscreen toggle
  const syncFullscreenUI = () => {
    const isFs = Boolean(document.fullscreenElement);
    fsLabel.textContent = isFs ? '退出全屏' : '全屏';
    btnFullscreen.classList.toggle('is-active', isFs);
  };

  btnFullscreen.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (_) {
      showToast('当前环境不支持自动全屏');
    }
  });
  document.addEventListener('fullscreenchange', syncFullscreenUI);
}

bootstrap();
