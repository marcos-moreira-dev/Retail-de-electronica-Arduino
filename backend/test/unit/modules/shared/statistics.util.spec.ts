import {
  mean,
  median,
  modeSummary,
  standardDeviation,
  toFrequencyItems,
} from '../../../../src/modules/shared/application/statistics.util';

describe('statistics util', () => {
  it('computes mean, median and standard deviation for finite values', () => {
    expect(mean([10, 20, 30])).toBe(20);
    expect(median([10, 20, 30, 40])).toBe(25);
    expect(standardDeviation([10, 20, 30])).toBeCloseTo(8.16, 2);
  });

  it('builds ordered frequency items and resolves mode ties', () => {
    expect(toFrequencyItems(['WHATSAPP', 'MOSTRADOR', 'WHATSAPP'])).toEqual([
      { value: 'WHATSAPP', count: 2, percentage: 66.67 },
      { value: 'MOSTRADOR', count: 1, percentage: 33.33 },
    ]);

    expect(modeSummary(['EFECTIVO', 'TARJETA', 'EFECTIVO', 'TARJETA'])).toEqual(
      {
        value: 'EFECTIVO',
        frequency: 2,
        ties: ['EFECTIVO', 'TARJETA'],
      },
    );
  });
});
