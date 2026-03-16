import { resolveListQueryParams } from '../../../src/common/utils/list-query';

describe('resolveListQueryParams', () => {
  it('prioritizes q and size over legacy search and limit', () => {
    expect(
      resolveListQueryParams({
        q: '  arduino uno  ',
        search: 'legacy',
        page: '2',
        size: '15',
        limit: '30',
      }),
    ).toEqual({
      search: 'arduino uno',
      page: 2,
      limit: 15,
    });
  });

  it('falls back to legacy params when preferred ones are absent', () => {
    expect(
      resolveListQueryParams({
        search: '  sensor  ',
        page: 3,
        limit: 25,
      }),
    ).toEqual({
      search: 'sensor',
      page: 3,
      limit: 25,
    });
  });

  it('ignores blank or invalid values', () => {
    expect(
      resolveListQueryParams({
        q: '   ',
        page: 'abc',
        size: '',
      }),
    ).toEqual({
      search: undefined,
      page: undefined,
      limit: undefined,
    });
  });
});
