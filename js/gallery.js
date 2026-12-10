import { createDefaultPhotos } from './artworks.js';
import { loadSavedPhotos, saveAllPhotos } from './state.js';

function compressImageFile(file, maxEdge = 1024) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxEdge / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => reject(new Error('Image decode failed'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export class GalleryController {
  constructor({ onPhotosChanged, onToast } = {}) {
    this.onPhotosChanged = onPhotosChanged || (() => {});
    this.onToast = onToast || (() => {});

    this.photos = [];
    this.currentIndex = 0;

    // Lightbox elements
    this.lightboxModal = document.getElementById('lightbox-modal');
    this.lightboxImg = document.getElementById('lightbox-img');
    this.lightboxCaption = document.getElementById('lightbox-caption');
    this.lightboxStamp = document.getElementById('lightbox-stamp');
    this.lightboxCounter = document.getElementById('lightbox-counter');
    this.btnLightboxClose = document.getElementById('btn-lightbox-close');
    this.btnPrevPhoto = document.getElementById('btn-prev-photo');
    this.btnNextPhoto = document.getElementById('btn-next-photo');

    // Gallery Manager elements
    this.galleryModal = document.getElementById('gallery-modal');
    this.galleryGrid = document.getElementById('gallery-grid');
    this.dropzone = document.getElementById('upload-dropzone');
    this.fileInput = document.getElementById('photo-file-input');
    this.btnGalleryOpen = document.getElementById('btn-photos');
    this.btnGalleryClose = document.getElementById('btn-gallery-close');
    this.btnGalleryDone = document.getElementById('btn-gallery-done');
    this.btnRestore = document.getElementById('btn-restore-photos');
    this.countBadge = document.getElementById('photo-count-badge');

    this.bindEvents();
  }

  async init() {
    const saved = await loadSavedPhotos();
    this.photos = saved.length > 0 ? saved : createDefaultPhotos();
    this.updateBadge();
    this.renderGalleryGrid();
    this.onPhotosChanged(this.photos);
  }

  updateBadge() {
    this.countBadge.textContent = String(this.photos.length);
  }

  bindEvents() {
    // Lightbox events
    this.btnLightboxClose.addEventListener('click', () => this.closeLightbox());
    this.lightboxModal.addEventListener('click', (e) => {
      if (e.target === this.lightboxModal) this.closeLightbox();
    });
    this.btnPrevPhoto.addEventListener('click', () => this.stepLightbox(-1));
    this.btnNextPhoto.addEventListener('click', () => this.stepLightbox(1));

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (!this.lightboxModal.classList.contains('is-hidden')) {
        if (e.key === 'Escape') this.closeLightbox();
        else if (e.key === 'ArrowLeft') this.stepLightbox(-1);
        else if (e.key === 'ArrowRight') this.stepLightbox(1);
      } else if (!this.galleryModal.classList.contains('is-hidden') && e.key === 'Escape') {
        this.closeGallery();
      }
    });

    // Gallery Manager events
    this.btnGalleryOpen.addEventListener('click', () => this.openGallery());
    this.btnGalleryClose.addEventListener('click', () => this.closeGallery());
    this.btnGalleryDone.addEventListener('click', () => this.closeGallery());
    this.galleryModal.addEventListener('click', (e) => {
      if (e.target === this.galleryModal) this.closeGallery();
    });

    this.fileInput.addEventListener('change', (e) => {
      if (e.target.files?.length) {
        this.handleFiles(e.target.files);
        e.target.value = '';
      }
    });

    this.dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.dropzone.classList.add('is-dragover');
    });
    this.dropzone.addEventListener('dragleave', () => {
      this.dropzone.classList.remove('is-dragover');
    });
    this.dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      this.dropzone.classList.remove('is-dragover');
      if (e.dataTransfer?.files?.length) {
        this.handleFiles(e.dataTransfer.files);
      }
    });

    this.btnRestore.addEventListener('click', async () => {
      this.photos = createDefaultPhotos();
      await saveAllPhotos(this.photos);
      this.updateBadge();
      this.renderGalleryGrid();
      this.onPhotosChanged(this.photos);
      this.onToast('已恢复默认 5 张冬日插画');
    });
  }

  async handleFiles(fileList) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      this.onToast('请选择图片格式文件');
      return;
    }

    const newItems = [];
    for (const file of files.slice(0, 12)) {
      try {
        const dataUrl = await compressImageFile(file, 1024);
        const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 18) || '冬日记忆';
        newItems.push({
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          caption: baseName,
          stamp: 'WINTER MEMORY',
          dataUrl,
          isDefault: false
        });
      } catch (_) {
        // Skip unreadable image
      }
    }

    if (newItems.length > 0) {
      // If user uploads photos while only defaults are present, keep them or append smoothly
      const allDefaults = this.photos.every((p) => p.isDefault);
      this.photos = allDefaults ? [...newItems, ...this.photos.slice(0, Math.max(0, 5 - newItems.length))] : [...this.photos, ...newItems];
      await saveAllPhotos(this.photos);
      this.updateBadge();
      this.renderGalleryGrid();
      this.onPhotosChanged(this.photos);
      this.onToast(`已添加 ${newItems.length} 张照片到星河拍立得`);
    }
  }

  renderGalleryGrid() {
    this.galleryGrid.innerHTML = '';
    this.photos.forEach((photo, idx) => {
      const card = document.createElement('div');
      card.className = 'gallery-item';

      const img = document.createElement('img');
      img.className = 'gallery-thumb';
      img.src = photo.dataUrl;
      img.alt = photo.caption || `照片 ${idx + 1}`;
      img.addEventListener('click', () => {
        this.closeGallery();
        this.openLightbox(idx);
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'gallery-del-btn';
      delBtn.type = 'button';
      delBtn.title = '删除这张照片';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', async () => {
        if (this.photos.length <= 1) {
          this.onToast('至少保留 1 张拍立得照片哦');
          return;
        }
        this.photos.splice(idx, 1);
        await saveAllPhotos(this.photos);
        this.updateBadge();
        this.renderGalleryGrid();
        this.onPhotosChanged(this.photos);
      });

      const input = document.createElement('input');
      input.className = 'gallery-caption-input';
      input.type = 'text';
      input.maxLength = 20;
      input.value = photo.caption || '';
      input.placeholder = '写一句拍立得配文...';
      input.addEventListener('change', async () => {
        photo.caption = input.value.trim() || '冬日记忆';
        await saveAllPhotos(this.photos);
        this.onPhotosChanged(this.photos);
      });

      card.append(img, delBtn, input);
      this.galleryGrid.appendChild(card);
    });
  }

  openGallery() {
    this.renderGalleryGrid();
    this.galleryModal.classList.remove('is-hidden');
  }

  closeGallery() {
    this.galleryModal.classList.add('is-hidden');
  }

  openLightbox(index = 0) {
    if (this.photos.length === 0) return;
    this.currentIndex = ((index % this.photos.length) + this.photos.length) % this.photos.length;
    this.renderLightbox();
    this.lightboxModal.classList.remove('is-hidden');
  }

  closeLightbox() {
    this.lightboxModal.classList.add('is-hidden');
  }

  stepLightbox(delta) {
    if (this.photos.length === 0) return;
    this.currentIndex = (this.currentIndex + delta + this.photos.length) % this.photos.length;
    this.renderLightbox();
  }

  renderLightbox() {
    const item = this.photos[this.currentIndex];
    if (!item) return;
    this.lightboxImg.src = item.dataUrl;
    this.lightboxCaption.textContent = item.caption || '冬日记忆';
    this.lightboxStamp.textContent = item.stamp || 'WINTER MEMORY';
    this.lightboxCounter.textContent = `${this.currentIndex + 1} / ${this.photos.length}`;
  }
}
