import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { Dashboard } from './dashboard';
import { ProjectService } from '../services/project.service';
import { ToastService } from '../services/toast.service';
import { CategoryService } from '../services/catergory.service';
import { TaskService } from '../services/task.service';
import { DashboardNavigationService } from '../services/dashboard-navigation.service';

describe('Dashboard (Projetos)', () => {
    let projectServiceMock: {
        getProjects: ReturnType<typeof vi.fn>;
        saveProjects: ReturnType<typeof vi.fn>;
        editProject: ReturnType<typeof vi.fn>;
    };
    let toastServiceMock: { show: ReturnType<typeof vi.fn> };
    let categoryServiceMock: { getCategorys: ReturnType<typeof vi.fn> };
    let taskServiceMock: {
        getTaks: ReturnType<typeof vi.fn>;
        getFilesByTask: ReturnType<typeof vi.fn>;
    };

    beforeEach(async () => {
        projectServiceMock = {
            getProjects: vi.fn().mockReturnValue(
                of([
                    { id: 1, name: 'Organize project', description: 'Organização pessoal' },
                    { id: 2, name: 'CorujaSec', description: 'Segurança da informação' },
                ])
            ),
            saveProjects: vi.fn().mockReturnValue(of({})),
            editProject: vi.fn().mockReturnValue(of({})),
        };
        toastServiceMock = { show: vi.fn() };
        categoryServiceMock = { getCategorys: vi.fn().mockReturnValue(of([])) };
        taskServiceMock = {
            getTaks: vi.fn().mockReturnValue(of([])),
            getFilesByTask: vi.fn().mockReturnValue(of([])),
        };

        await TestBed.configureTestingModule({
            imports: [Dashboard],
            providers: [
                { provide: ProjectService, useValue: projectServiceMock },
                { provide: ToastService, useValue: toastServiceMock },
                { provide: CategoryService, useValue: categoryServiceMock },
                { provide: TaskService, useValue: taskServiceMock },
            ],
        }).compileComponents();
    });

    it('deve renderizar os cards de projetos no grid responsivo', () => {
        const fixture = TestBed.createComponent(Dashboard);
        fixture.detectChanges();

        const cards = fixture.nativeElement.querySelectorAll('.project-card');
        expect(cards.length).toBe(2);
        expect(cards[0].textContent).toContain('Organize project');
        expect(cards[1].textContent).toContain('CorujaSec');
    });

    it('deve exibir estado vazio quando não houver projetos', () => {
        projectServiceMock.getProjects.mockReturnValue(of([]));
        const fixture = TestBed.createComponent(Dashboard);
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();
        expect(fixture.nativeElement.querySelectorAll('.project-card').length).toBe(0);
    });

    it('deve salvar um novo projeto quando o formulário for válido', () => {
        const fixture = TestBed.createComponent(Dashboard);
        const component = fixture.componentInstance;
        fixture.detectChanges();

        const modalMock = { fechar: vi.fn() };
        component.form.setValue({ name: 'Novo', description: 'Descrição válida' });
        component.salvar(modalMock);

        expect(modalMock.fechar).toHaveBeenCalled();
        expect(projectServiceMock.saveProjects).toHaveBeenCalledWith('Novo', 'Descrição válida');
    });

    it('deve preencher formulário ao editar projeto e salvar edição', () => {
        const fixture = TestBed.createComponent(Dashboard);
        const component = fixture.componentInstance;
        fixture.detectChanges();

        const modalMock = { abrir: vi.fn(), fechar: vi.fn() };
        const projeto = component.projects()[0];

        component.projectEdit(modalMock, projeto);
        expect(modalMock.abrir).toHaveBeenCalled();
        expect(component.form.value.name).toBe('Organize project');

        component.form.patchValue({ name: 'Organize v2' });
        component.edit(modalMock);

        expect(modalMock.fechar).toHaveBeenCalled();
        expect(projectServiceMock.editProject).toHaveBeenCalledWith(1, 'Organize v2', 'Organização pessoal');
    });

    it('deve alternar para a visão de tarefas e voltar para projetos', () => {
        const fixture = TestBed.createComponent(Dashboard);
        const component = fixture.componentInstance;
        fixture.detectChanges();

        const tarefasBtn = fixture.nativeElement.querySelector('.project-card .btn-primary') as HTMLButtonElement;
        tarefasBtn.click();
        fixture.detectChanges();
        expect(component.isShowTask).toBe(true);
        expect(fixture.nativeElement.querySelector('app-task')).not.toBeNull();

        const voltarBtn = fixture.nativeElement.querySelector('.back-btn') as HTMLButtonElement;
        voltarBtn.click();
        fixture.detectChanges();
        expect(component.isShowTask).toBe(false);
        expect(fixture.nativeElement.querySelector('.projects-grid')).not.toBeNull();
    });

    it('deve voltar para projetos quando o menu lateral acionar Projetos estando em tarefas', () => {
        const fixture = TestBed.createComponent(Dashboard);
        const component = fixture.componentInstance;
        const dashboardNav = TestBed.inject(DashboardNavigationService);
        fixture.detectChanges();

        const tarefasBtn = fixture.nativeElement.querySelector('.project-card .btn-primary') as HTMLButtonElement;
        tarefasBtn.click();
        fixture.detectChanges();
        expect(component.isShowTask).toBe(true);

        dashboardNav.notifyShowProjects();
        fixture.detectChanges();
        expect(component.isShowTask).toBe(false);
        expect(component.project).toBeUndefined();
        expect(fixture.nativeElement.querySelector('.projects-grid')).not.toBeNull();
    });
});
