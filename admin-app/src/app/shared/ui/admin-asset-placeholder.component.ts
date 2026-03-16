import { CommonModule } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';

@Component({
  selector: 'app-admin-asset-placeholder',
  imports: [CommonModule],
  template: `
    <div class="admin-asset-frame" [style.aspect-ratio]="aspectRatio()">
      <img
        *ngIf="shouldRenderImage()"
        class="admin-asset-frame__image"
        [class.admin-asset-frame__image--ready]="isLoaded()"
        [src]="resolvedSrc()"
        [alt]="resolvedAlt()"
        [style.object-fit]="fit()"
        [attr.loading]="size() === 'wide' ? 'eager' : 'lazy'"
        (load)="handleLoad()"
        (error)="handleError()"
      />
      <div class="admin-asset-placeholder" [class.admin-asset-placeholder--hidden]="isLoaded()">
        <span class="admin-asset-placeholder__eyebrow">{{ label() }}</span>
        <strong class="admin-asset-placeholder__title">{{ title() }}</strong>
        <span class="admin-asset-placeholder__note">La visual de apoyo estara disponible en esta seccion.</span>
      </div>
    </div>
  `,
  styles: `
    .admin-asset-frame {
      position: relative;
      overflow: hidden;
      width: 100%;
      border: 1px dashed rgba(15, 118, 110, 0.32);
      border-radius: 18px;
      background:
        linear-gradient(135deg, rgba(20, 184, 166, 0.08), rgba(15, 23, 42, 0.04)),
        var(--admin-surface-alt);
    }

    .admin-asset-frame__image,
    .admin-asset-placeholder {
      position: absolute;
      inset: 0;
    }

    .admin-asset-frame__image {
      width: 100%;
      height: 100%;
      display: block;
    }

    .admin-asset-placeholder {
      display: grid;
      gap: 12px;
      padding: 18px;
      align-content: center;
    }

    .admin-asset-placeholder--hidden {
      display: none;
    }

    .admin-asset-placeholder__eyebrow {
      color: var(--admin-brand);
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    .admin-asset-placeholder__title {
      font-family: var(--font-display);
      font-size: 1rem;
      line-height: 1.25;
    }

    .admin-asset-placeholder__note {
      font-size: 0.88rem;
      line-height: 1.6;
      color: var(--admin-text-muted);
    }
  `
})
export class AdminAssetPlaceholderComponent {
  readonly label = input('Imagen pendiente');
  readonly title = input.required<string>();
  readonly path = input.required<string>();
  readonly size = input<'wide' | 'landscape' | 'portrait'>('landscape');
  readonly alt = input<string | null>(null);
  readonly fit = input<'cover' | 'contain'>('cover');

  private readonly loadedSrc = signal<string | null>(null);
  private readonly failedSrc = signal<string | null>(null);

  protected readonly resolvedSrc = computed(() => this.toPublicAssetPath(this.path()));
  protected readonly resolvedAlt = computed(() => this.alt() ?? this.title());
  protected readonly isLoaded = computed(() => this.loadedSrc() === this.resolvedSrc());
  protected readonly shouldRenderImage = computed(() => this.failedSrc() !== this.resolvedSrc());

  protected aspectRatio(): string {
    switch (this.size()) {
      case 'portrait':
        return '4 / 5';
      case 'wide':
        return '16 / 7';
      default:
        return '4 / 3';
    }
  }

  protected handleLoad(): void {
    this.loadedSrc.set(this.resolvedSrc());
    this.failedSrc.set(null);
  }

  protected handleError(): void {
    this.failedSrc.set(this.resolvedSrc());
  }

  private toPublicAssetPath(path: string): string {
    const normalized = path.replace(/\\/g, '/');

    if (normalized.startsWith('/')) {
      return normalized;
    }

    const publicMarker = '/public/';
    const publicIndex = normalized.indexOf(publicMarker);
    if (publicIndex >= 0) {
      return normalized.slice(publicIndex + publicMarker.length - 1);
    }

    if (normalized.startsWith('public/')) {
      return `/${normalized.slice('public'.length)}`;
    }

    return `/${normalized.replace(/^\.?\//, '')}`;
  }
}
