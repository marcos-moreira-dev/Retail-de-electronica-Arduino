import { Component, input } from '@angular/core';

@Component({
  selector: 'app-storefront-icon',
  template: `
    <img
      class="sf-icon"
      [class.sf-icon--muted]="tone() === 'muted'"
      [src]="'/icons/tabler/' + name() + '.svg'"
      alt=""
      aria-hidden="true"
      [width]="size()"
      [height]="size()"
      loading="lazy"
      decoding="async"
    />
  `,
  styles: `
    .sf-icon {
      display: block;
      flex: 0 0 auto;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .sf-icon--muted {
      opacity: 0.72;
    }
  `
})
export class StorefrontIconComponent {
  readonly name = input.required<string>();
  readonly label = input('');
  readonly size = input(18);
  readonly tone = input<'default' | 'muted'>('default');
}
