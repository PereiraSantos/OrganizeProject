import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { CategoryComponent } from './category.component';
import { CategoryService } from '../../services/catergory.service';
import { ToastService } from '../../services/toast.service';

describe('CategoryComponent', () => {
    let categoryServiceMock: {
        getCategorys: ReturnType<typeof vi.fn>;
        saveCategory: ReturnType<typeof vi.fn>;
    };
    let toastServiceMock: { show: ReturnType<typeof vi.fn> };

    beforeEach(async () => {
        categoryServiceMock = {
            getCategorys: vi.fn().mockReturnValue(of([{ id: 1, name: 'Programação', color: 0 }])),
            saveCategory: vi.fn().mockReturnValue(of({})),
        };
        toastServiceMock = { show: vi.fn() };

        await TestBed.configureTestingModule({
            imports: [CategoryComponent],
            providers: [
                { provide: CategoryService, useValue: categoryServiceMock },
                { provide: ToastService, useValue: toastServiceMock },
            ],
        }).compileComponents();
    });

    it('deve listar categorias cadastradas', () => {
        const fixture = TestBed.createComponent(CategoryComponent);
        fixture.detectChanges();

        const items = fixture.nativeElement.querySelectorAll('.color-category');
        expect(items.length).toBe(1);
        expect(items[0].textContent).toContain('Programação');
    });

    it('deve selecionar cor e salvar nova categoria válida', () => {
        const fixture = TestBed.createComponent(CategoryComponent);
        const component = fixture.componentInstance;
        fixture.detectChanges();

        const segundaCor = component.colors()[1];
        component.selectColor(segundaCor);
        expect(component.selectedColor.id).toBe(1);

        component.form.setValue({ title: 'Estudos' });
        component.salvar();

        expect(categoryServiceMock.saveCategory).toHaveBeenCalledWith('Estudos', 1);
    });

    it('deve exibir estado vazio quando não houver categorias', () => {
        categoryServiceMock.getCategorys.mockReturnValue(of([]));
        const fixture = TestBed.createComponent(CategoryComponent);
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();
    });
});
