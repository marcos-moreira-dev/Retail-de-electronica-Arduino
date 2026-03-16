export type FrequencyItem<T> = {
  value: T;
  count: number;
  percentage: number;
};

export type ModeSummary<T> = {
  value: T | null;
  frequency: number;
  ties: T[];
};

function compareFrequencyValues<T>(left: T, right: T) {
  return String(left).localeCompare(String(right), 'es');
}

function finiteNumbers(values: number[]) {
  return values.filter((value) => Number.isFinite(value));
}

export function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function mean(values: number[]) {
  const numbers = finiteNumbers(values);
  if (numbers.length === 0) return null;

  return numbers.reduce((acc, value) => acc + value, 0) / numbers.length;
}

export function median(values: number[]) {
  const numbers = finiteNumbers(values).sort((a, b) => a - b);
  if (numbers.length === 0) return null;

  const middle = Math.floor(numbers.length / 2);
  if (numbers.length % 2 === 0) {
    return (numbers[middle - 1] + numbers[middle]) / 2;
  }

  return numbers[middle];
}

export function standardDeviation(values: number[]) {
  const numbers = finiteNumbers(values);
  if (numbers.length === 0) return null;

  const avg = mean(numbers);
  if (avg === null) return null;

  const variance =
    numbers.reduce((acc, value) => acc + (value - avg) ** 2, 0) /
    numbers.length;

  return Math.sqrt(variance);
}

export function toFrequencyItems<T extends string | number>(
  values: T[],
): FrequencyItem<T>[] {
  if (values.length === 0) return [];

  const counts = new Map<T, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  const total = values.length;
  return Array.from(counts.entries())
    .map(([value, count]) => ({
      value,
      count,
      percentage: round2((count / total) * 100),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count;
      }

      return compareFrequencyValues(a.value, b.value);
    });
}

export function modeSummary<T extends string | number>(
  values: T[],
): ModeSummary<T> {
  const frequencies = toFrequencyItems(values);
  if (frequencies.length === 0) {
    return {
      value: null,
      frequency: 0,
      ties: [],
    };
  }

  const topFrequency = frequencies[0].count;
  const ties = frequencies
    .filter((item) => item.count === topFrequency)
    .map((item) => item.value);

  return {
    value: ties[0] ?? null,
    frequency: topFrequency,
    ties,
  };
}
