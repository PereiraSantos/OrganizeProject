import { TestBed } from '@angular/core/testing';
import { ModalComponent } from './modal.component';

describe('ModalComponent', () => {
    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ModalComponent],
        }).compileComponents();
    });

    it('deve iniciar fechado e abrir/fechar corretamente', () => {
        const fixture = TestBed.createComponent(ModalComponent);
        const component = fixture.componentInstance;
        component.titulo = 'Editar Projeto';
        fixture.detectChanges();

        const overlay = fixture.nativeElement.querySelector('.modal-overlay') as HTMLElement;
        expect(component.exibir).toBe(false);
        expect(overlay.classList.contains('show')).toBe(false);

        component.abrir();
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        expect(component.exibir).toBe(true);
        expect(overlay.classList.contains('show')).toBe(true);

        const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
        expect(dialog.getAttribute('aria-modal')).toBe('true');
        expect(dialog.getAttribute('aria-label')).toBe('Editar Projeto');

        component.fechar();
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        expect(component.exibir).toBe(false);
        expect(overlay.classList.contains('show')).toBe(false);
    });

    it('deve fechar ao clicar no botão de fechar e no backdrop', () => {
        const fixture = TestBed.createComponent(ModalComponent);
        const component = fixture.componentInstance;
        fixture.detectChanges();

        component.abrir();
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();

        const closeBtn = fixture.nativeElement.querySelector('.btn-fechar') as HTMLButtonElement;
        closeBtn.click();
        fixture.detectChanges();
        expect(component.exibir).toBe(false);

        component.abrir();
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        const overlay = fixture.nativeElement.querySelector('.modal-overlay') as HTMLElement;
        overlay.click();
        fixture.detectChanges();
        expect(component.exibir).toBe(false);
    });
});
