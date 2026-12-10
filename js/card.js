export class GreetingCardController {
  constructor({ onLaunchTree } = {}) {
    this.bookEl = document.getElementById('card-book');
    this.hintEl = document.getElementById('card-hint-text');
    this.coverToggleBtn = document.getElementById('btn-cover-toggle');
    this.coverToggleLabel = document.getElementById('cover-toggle-label');
    this.launchBtn = document.getElementById('btn-launch-tree');

    this.onLaunchTree = onLaunchTree || (() => {});
    this.isOpen = true;
    this.isTransitioning = false;
    this._timer = null;

    this.bindEvents();
    this.syncUI();
  }

  bindEvents() {
    this.bookEl.addEventListener('click', () => {
      if (this.isTransitioning) return;
      if (this.isOpen) {
        this.foldAndLaunchTree();
      } else {
        this.openCard();
      }
    });

    this.bookEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.bookEl.click();
      }
    });

    this.coverToggleBtn.addEventListener('click', () => {
      if (this.isTransitioning) return;
      if (this.isOpen) {
        this.closeToCover();
      } else {
        this.openCard();
      }
    });

    this.launchBtn.addEventListener('click', () => {
      if (this.isTransitioning) return;
      this.launchFromCover();
    });
  }

  syncUI() {
    this.bookEl.classList.toggle('is-open', this.isOpen);
    if (this.isOpen) {
      this.coverToggleLabel.textContent = '返回封面';
      this.hintEl.textContent = '轻触信纸，合上贺卡并点亮星河圣诞树';
      this.launchBtn.classList.add('is-hidden');
      this.bookEl.setAttribute('aria-label', '点击合上贺卡并点亮圣诞树');
    } else {
      this.coverToggleLabel.textContent = '展开信纸';
      this.hintEl.textContent = '轻触封面重新展开信纸，或点击右侧点亮圣诞树';
      this.launchBtn.classList.remove('is-hidden');
      this.bookEl.setAttribute('aria-label', '点击封面重新展开信纸');
    }
  }

  openCard() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    this.isTransitioning = false;
    this.bookEl.classList.remove('is-launching');
    this.isOpen = true;
    this.syncUI();
  }

  closeToCover() {
    this.isOpen = false;
    this.syncUI();
  }

  foldAndLaunchTree() {
    this.isTransitioning = true;
    this.isOpen = false;
    this.bookEl.classList.remove('is-open');
    this.hintEl.textContent = '正在封缄冬日来信…';

    // Wait for the 3D cover fold to land (~920ms), then golden launch into Phase 2
    this._timer = window.setTimeout(() => {
      this.launchFromCover();
    }, 920);
  }

  launchFromCover() {
    this.isTransitioning = true;
    this.launchBtn.classList.add('is-hidden');
    this.bookEl.classList.add('is-launching');
    this.hintEl.textContent = '星光正在点亮…';

    this._timer = window.setTimeout(() => {
      this.isTransitioning = false;
      this.bookEl.classList.remove('is-launching');
      this.onLaunchTree();
    }, 520);
  }
}
