import { Component, input } from '@angular/core';

@Component({
  selector: 'app-admin-icon',
  template: `
    <img
      class="admin-icon"
      [class.admin-icon--muted]="tone() === 'muted'"
      [src]="'/icons/tabler/' + name() + '.svg'"
      [alt]="label()"
      [width]="size()"
      [height]="size()"
      loading="lazy"
      decoding="async"
    />
  `,
  styles: `
    .admin-icon {
      display: inline-block;
      flex: 0 0 auto;
    }

    .admin-icon--muted {
      opacity: 0.72;
    }
  `
})
export class AdminIconComponent {
  readonly name = input.required<string>();
  readonly label = input('');
  readonly size = input(18);
  readonly tone = input<'default' | 'muted'>('default');
}
