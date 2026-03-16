import { BadRequestException } from '@nestjs/common';

import { resolveSortQueryParams } from '../../../src/common/utils/sort-query';

describe('resolveSortQueryParams', () => {
  const allowedFields = ['createdAt', 'name', 'status'] as const;

  it('uses fallback when sort is absent', () => {
    expect(
      resolveSortQueryParams({
        allowedFields,
        fallback: {
          field: 'createdAt',
          direction: 'desc',
        },
      }),
    ).toEqual({
      field: 'createdAt',
      direction: 'desc',
    });
  });

  it('supports explicit order parameter', () => {
    expect(
      resolveSortQueryParams({
        sort: 'name',
        order: 'asc',
        allowedFields,
        fallback: {
          field: 'createdAt',
          direction: 'desc',
        },
      }),
    ).toEqual({
      field: 'name',
      direction: 'asc',
    });
  });

  it('supports shorthand sort formats', () => {
    expect(
      resolveSortQueryParams({
        sort: '-createdAt',
        allowedFields,
        fallback: {
          field: 'createdAt',
          direction: 'asc',
        },
      }),
    ).toEqual({
      field: 'createdAt',
      direction: 'desc',
    });

    expect(
      resolveSortQueryParams({
        sort: 'status:asc',
        allowedFields,
        fallback: {
          field: 'createdAt',
          direction: 'desc',
        },
      }),
    ).toEqual({
      field: 'status',
      direction: 'asc',
    });
  });

  it('rejects invalid sort field or direction', () => {
    expect(() =>
      resolveSortQueryParams({
        sort: 'unknown',
        allowedFields,
        fallback: {
          field: 'createdAt',
          direction: 'desc',
        },
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      resolveSortQueryParams({
        sort: 'name',
        order: 'sideways',
        allowedFields,
        fallback: {
          field: 'createdAt',
          direction: 'desc',
        },
      }),
    ).toThrow(BadRequestException);
  });
});
