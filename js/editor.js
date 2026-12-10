import { DEFAULT_LETTER, buildShareUrl, saveLetterSettings } from './state.js';

export class LetterEditorController {
  constructor({ settings, audio, onSettingsChange, onToast } = {}) {
    this.settings = { ...settings };
    this.audio = audio;
    this.onSettingsChange = onSettingsChange || (() => {});
    this.onToast = onToast || (() => {});

    this.drawer = document.getElementById('editor-drawer');
    this.btnOpen = document.getElementById('btn-edit-letter');
    this.btnClose = document.getElementById('btn-editor-close');
    this.btnReset = document.getElementById('btn-reset-letter');
    this.btnCopyShare = document.getElementById('btn-copy-share');

    this.inputSalutation = document.getElementById('input-salutation');
    this.inputBody = document.getElementById('input-body');
    this.inputSignature = document.getElementById('input-signature');
    this.inputDate = document.getElementById('input-date');
    this.inputSkyTitle = document.getElementById('input-sky-title');
    this.themeChips = Array.from(document.querySelectorAll('.theme-chip'));

    this.inputAudio = document.getElementById('input-custom-audio');
    this.btnResetAudio = document.getElementById('btn-reset-audio');
    this.audioHint = document.getElementById('audio-status-hint');

    this.syncInputs();
    this.bindEvents();
  }

  syncInputs() {
    this.inputSalutation.value = this.settings.salutation;
    this.inputBody.value = this.settings.body;
    this.inputSignature.value = this.settings.signature;
    this.inputDate.value = this.settings.date;
    this.inputSkyTitle.value = this.settings.skyTitle;
    this.themeChips.forEach((chip) => {
      chip.classList.toggle('is-selected', chip.dataset.theme === this.settings.theme);
    });
  }

  bindEvents() {
    this.btnOpen.addEventListener('click', () => this.open());
    this.btnClose.addEventListener('click', () => this.close());
    this.drawer.addEventListener('click', (e) => {
      if (e.target === this.drawer) this.close();
    });

    const onTextUpdate = () => {
      this.settings = saveLetterSettings({
        ...this.settings,
        salutation: this.inputSalutation.value,
        body: this.inputBody.value,
        signature: this.inputSignature.value,
        date: this.inputDate.value,
        skyTitle: this.inputSkyTitle.value
      });
      this.onSettingsChange(this.settings);
    };

    [this.inputSalutation, this.inputBody, this.inputSignature, this.inputDate, this.inputSkyTitle].forEach((el) => {
      el.addEventListener('input', onTextUpdate);
    });

    this.themeChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        this.settings = saveLetterSettings({
          ...this.settings,
          theme: chip.dataset.theme
        });
        this.syncInputs();
        this.onSettingsChange(this.settings);
      });
    });

    this.btnReset.addEventListener('click', () => {
      this.settings = saveLetterSettings({ ...DEFAULT_LETTER });
      this.syncInputs();
      this.onSettingsChange(this.settings);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      this.onToast('已恢复默认信纸与星河主题');
    });

    this.btnCopyShare.addEventListener('click', async () => {
      const url = buildShareUrl(this.settings);
      window.history.replaceState(null, '', new URL(url).hash);
      try {
        await navigator.clipboard.writeText(url);
        this.onToast('专属信件链接已复制，快发给 TA 吧 ✦');
      } catch (_) {
        this.onToast('已生成专属链接到地址栏，可直接复制分享');
      }
    });

    this.inputAudio.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      this.audio.setCustomAudioFile(file);
      this.btnResetAudio.classList.remove('is-hidden');
      this.audioHint.textContent = `当前：${file.name}`;
      this.onToast('已加载自定义背景音乐');
      e.target.value = '';
    });

    this.btnResetAudio.addEventListener('click', () => {
      this.audio.clearCustomAudio();
      this.btnResetAudio.classList.add('is-hidden');
      this.audioHint.textContent = '当前：内置冬日八音盒合成旋律';
      this.onToast('已切换回内置冬日八音盒旋律');
    });
  }

  open() {
    this.syncInputs();
    this.drawer.classList.remove('is-hidden');
  }

  close() {
    this.drawer.classList.add('is-hidden');
  }
}
