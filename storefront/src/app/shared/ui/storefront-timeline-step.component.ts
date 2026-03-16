import { CommonModule, DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';

import { StorefrontOrderTimelineItem } from '../../core/api/storefront-api.models';

@Component({
  selector: 'app-storefront-timeline-step',
  imports: [CommonModule, DatePipe],
  template: `
    <article class="sf-card sf-timeline-step">
      <div class="sf-timeline-step__head">
        <strong>{{ index() }}. {{ step().label }}</strong>
        <span class="sf-badge">
          {{ step().occurredAt ? (step().occurredAt | date: 'short') : pendingLabel() }}
        </span>
      </div>
      <p class="sf-copy">
        {{ step().completed ? completedCopy() : pendingCopy() }}
      </p>
    </article>
  `,
  styles: `
    .sf-timeline-step {
      display: grid;
      gap: 12px;
    }

    .sf-timeline-step__head {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: center;
      flex-wrap: wrap;
    }
  `
})
export class StorefrontTimelineStepComponent {
  readonly step = input.required<StorefrontOrderTimelineItem>();
  readonly index = input.required<number>();
  readonly pendingLabel = input('Pendiente');
  readonly completedCopy = input('Paso completado dentro del flujo operativo de la orden.');
  readonly pendingCopy = input('Este hito aún no se registra para la orden.');
}
