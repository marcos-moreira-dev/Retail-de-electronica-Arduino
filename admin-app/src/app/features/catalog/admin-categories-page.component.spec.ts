import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSessionService } from '../../core/auth/admin-session.service';

import { AdminCategoriesPageComponent } from './admin-categories-page.component';

describe('AdminCategoriesPageComponent', () => {
  let apiMock: {
    listCategories: ReturnType<typeof vi.fn>;
    createCategory: ReturnType<typeof vi.fn>;
    updateCategory: ReturnType<typeof vi.fn>;
    setCategoryActive: ReturnType<typeof vi.fn>;
    setCategoryPublished: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminCategoriesPageComponent],
      providers: [
        {
          provide: AdminApiService,
          useValue: apiMock
        },
        {
          provide: AdminSessionService,
          useValue: {
            hasAnyRole: vi.fn(() => true)
          }
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AdminCategoriesPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listCategories: vi.fn(),
      createCategory: vi.fn(),
      updateCategory: vi.fn(),
      setCategoryActive: vi.fn(),
      setCategoryPublished: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea categorias con nombre demasiado corto', async () => {
    const component = await createComponent();
    component.categoryForm = {
      name: ' a ',
      description: '',
      published: false
    };

    await component.saveCategory();

    expect(component.actionMessage).toBe(
      'La categoria necesita un nombre de al menos 2 caracteres.'
    );
    expect(apiMock.createCategory).not.toHaveBeenCalled();
    expect(apiMock.updateCategory).not.toHaveBeenCalled();
  });

  it('crea categoria con payload saneado y recarga listado', async () => {
    const component = await createComponent();
    apiMock.createCategory.mockReturnValue(of({ id: 14 }));
    apiMock.listCategories.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );
    component.categoryForm = {
      name: '  Sensores y actuadores  ',
      description: '  Catalogo comercial principal  ',
      published: true
    };

    await component.saveCategory();

    expect(apiMock.createCategory).toHaveBeenCalledWith({
      name: 'Sensores y actuadores',
      description: 'Catalogo comercial principal',
      published: true
    });
    expect(apiMock.listCategories).toHaveBeenCalledTimes(1);
    expect(component.actionMessage).toBe('Categoria creada correctamente.');
    expect(component.editingCategoryId).toBeNull();
    expect(component.categoryForm).toEqual({
      name: '',
      description: '',
      published: false
    });
  });

  it('actualiza una categoria en modo edicion', async () => {
    const component = await createComponent();
    apiMock.updateCategory.mockReturnValue(of({ id: 7 }));
    apiMock.listCategories.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );

    component.editCategory({
      id: 7,
      name: 'Sensores',
      description: 'Linea base',
      active: true,
      published: true,
      createdAt: '2026-03-08T00:00:00.000Z',
      updatedAt: '2026-03-08T00:00:00.000Z'
    });
    component.categoryForm.name = '  Sensores precision ';
    component.categoryForm.description = '   ';
    component.categoryForm.published = false;

    await component.saveCategory();

    expect(apiMock.updateCategory).toHaveBeenCalledWith(7, {
      name: 'Sensores precision',
      description: undefined,
      published: false
    });
    expect(component.actionMessage).toBe('Categoria actualizada correctamente.');
  });
});
