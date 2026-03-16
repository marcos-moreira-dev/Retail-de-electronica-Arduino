import { CommonModule } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';

@Component({
  selector: 'app-storefront-asset-placeholder',
  imports: [CommonModule],
  template: `
    <div class="sf-asset-frame" [style.aspect-ratio]="aspectRatio()">
      <img
        *ngIf="shouldRenderImage()"
        class="sf-asset-frame__image"
        [class.sf-asset-frame__image--ready]="isLoaded()"
        [src]="resolvedSrc()"
        [alt]="resolvedAlt()"
        [style.object-fit]="fit()"
        [attr.loading]="size() === 'wide' ? 'eager' : 'lazy'"
        (load)="handleLoad()"
        (error)="handleError()"
      />
      <div class="sf-asset-placeholder" [class.sf-asset-placeholder--hidden]="isLoaded()">
        <span class="sf-asset-placeholder__eyebrow">{{ label() }}</span>
        <strong class="sf-asset-placeholder__title">{{ title() }}</strong>
        <span class="sf-asset-placeholder__note">La imagen de apoyo estara disponible en esta vista.</span>
      </div>
    </div>
  `,
  styles: `
    .sf-asset-frame {
      position: relative;
      overflow: hidden;
      width: 100%;
      border: 1px dashed rgba(15, 118, 110, 0.34);
      border-radius: 18px;
      background:
        linear-gradient(135deg, rgba(20, 184, 166, 0.1), rgba(15, 23, 42, 0.04)),
        var(--sf-surface-alt);
    }

    .sf-asset-frame__image,
    .sf-asset-placeholder {
      position: absolute;
      inset: 0;
    }

    .sf-asset-frame__image {
      width: 100%;
      height: 100%;
      display: block;
    }

    .sf-asset-frame__image--ready {
      opacity: 1;
    }

    .sf-asset-placeholder {
      display: grid;
      gap: 12px;
      padding: 18px;
      align-content: center;
    }

    .sf-asset-placeholder--hidden {
      display: none;
    }

    .sf-asset-placeholder__eyebrow {
      color: var(--sf-brand);
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    .sf-asset-placeholder__title {
      font-family: var(--font-display);
      font-size: 1rem;
      line-height: 1.25;
    }

    .sf-asset-placeholder__note {
      font-size: 0.88rem;
      line-height: 1.6;
      color: var(--sf-text-muted);
    }
  `
})
export class StorefrontAssetPlaceholderComponent {
  readonly label = input('Imagen pendiente');
  readonly title = input.required<string>();
  readonly path = input.required<string>();
  readonly size = input<'wide' | 'landscape' | 'square'>('landscape');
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
      case 'wide':
        return '16 / 7';
      case 'square':
        return '1';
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
