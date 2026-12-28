import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { Task } from './task.component';
import { CategoryService } from '../../services/catergory.service';
import { TaskService } from '../../services/task.service';
import { ToastService } from '../../services/toast.service';
import { Project } from '../../dashboard/project';
import { Status } from './status_enum';

describe('Task (Quadro Kanban)', () => {
    let categoryServiceMock: { getCategorys: ReturnType<typeof vi.fn> };
    let taskServiceMock: {
        getTaks: ReturnType<typeof vi.fn>;
        saveTask: ReturnType<typeof vi.fn>;
        updateStatus: ReturnType<typeof vi.fn>;
        uploadFiles: ReturnType<typeof vi.fn>;
        getFilesByTask: ReturnType<typeof vi.fn>;
        downloadFile: ReturnType<typeof vi.fn>;
        updateTask: ReturnType<typeof vi.fn>;
        updateFile: ReturnType<typeof vi.fn>;
    };
    let toastServiceMock: { show: ReturnType<typeof vi.fn> };

    beforeEach(async () => {
        categoryServiceMock = {
            getCategorys: vi.fn().mockReturnValue(of([{ id: 1, name: 'Programação', color: 0 }])),
        };
        taskServiceMock = {
            getTaks: vi.fn().mockReturnValue(
                of([
                    { id: 1, name: 'Tarefa A', description: 'Desc A', id_category: 1, id_project: 10, status: Status.Start },
                    { id: 2, name: 'Tarefa B', description: 'Desc B', id_category: 1, id_project: 10, status: Status.Make },
                    { id: 3, name: 'Tarefa C', description: 'Desc C', id_category: 1, id_project: 10, status: Status.Finish },
                    { id: 4, name: 'Tarefa D', description: 'Desc D', id_category: 1, id_project: 10, status: Status.Finish },
                ])
            ),
            saveTask: vi.fn().mockReturnValue(of({ id: 42 })),
            updateStatus: vi.fn().mockReturnValue(of({})),
            uploadFiles: vi.fn().mockReturnValue(of({})),
            getFilesByTask: vi.fn().mockImplementation((idTask: number) =>
                idTask === 1 ? of([{ id: 7, nome: 'notas.md' }]) : of([])
            ),
            downloadFile: vi.fn().mockReturnValue(
                of({
                    body: new Blob(['# notas'], { type: 'text/markdown' }),
                    headers: { get: () => 'attachment; filename="notas.md"' },
                })
            ),
            updateTask: vi.fn().mockReturnValue(of({})),
            updateFile: vi.fn().mockReturnValue(of({})),
        };
        toastServiceMock = { show: vi.fn() };

        await TestBed.configureTestingModule({
            imports: [Task],
            providers: [
                { provide: CategoryService, useValue: categoryServiceMock },
                { provide: TaskService, useValue: taskServiceMock },
                { provide: ToastService, useValue: toastServiceMock },
            ],
        }).compileComponents();
    });

    it('deve renderizar as 3 colunas Kanban com contadores corretos e cards sem prefixos legados', () => {
        const fixture = TestBed.createComponent(Task);
        fixture.componentInstance.project = new Project(10, 'Organize project', 'Desc');
        fixture.detectChanges();

        const el = fixture.nativeElement as HTMLElement;
        expect(el.querySelector('.tasks-title')?.textContent).toContain('Tarefas: Organize project');

        const counts = Array.from(el.querySelectorAll('.kanban-column-count')).map((c) => c.textContent?.trim());
        expect(counts).toEqual(['1', '1', '2']);

        const cards = el.querySelectorAll('.task-card');
        expect(cards.length).toBe(4);
        expect(cards[0].textContent).toContain('Tarefa A');
        expect(cards[0].textContent).toContain('Programação');
        expect(cards[0].textContent).not.toContain('Título:');
    });

    it('deve emitir evento back ao clicar no botão Projetos', () => {
        const fixture = TestBed.createComponent(Task);
        const component = fixture.componentInstance;
        const backSpy = vi.fn();
        component.back.subscribe(backSpy);
        fixture.detectChanges();

        const backBtn = fixture.nativeElement.querySelector('.back-btn') as HTMLButtonElement;
        backBtn.click();
        expect(backSpy).toHaveBeenCalled();
    });

    it('deve salvar uma nova tarefa quando o formulário for válido', () => {
        const fixture = TestBed.createComponent(Task);
        const component = fixture.componentInstance;
        component.project = new Project(10, 'Organize project', 'Desc');
        fixture.detectChanges();

        const modalMock = { fechar: vi.fn() };
        component.form.patchValue({ name: 'Nova tarefa', description: 'Detalhes' });
        component.salvar(modalMock);

        expect(modalMock.fechar).toHaveBeenCalled();
        expect(taskServiceMock.saveTask).toHaveBeenCalledWith('Nova tarefa', 'Detalhes', 1, 10);
        expect(taskServiceMock.uploadFiles).not.toHaveBeenCalled();
    });

    it('deve extrair o tipo do arquivo ao selecionar e rejeitar arquivos sem tipo permitido', () => {
        const fixture = TestBed.createComponent(Task);
        const component = fixture.componentInstance;
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('#file-extension-select')).toBeNull();

        const validFile = new File(['# Notas'], 'notas.md', { type: 'text/markdown' });
        const noExtFile = new File(['abc'], 'sem_extensao');
        const invalidExtFile = new File(['bin'], 'programa.exe');

        component.onFilesSelected({
            target: { files: [validFile, noExtFile, invalidExtFile], value: '' },
        } as unknown as Event);

        expect(component.selectedFiles().length).toBe(1);
        expect(component.selectedFiles()[0]).toEqual({
            file: validFile,
            extension: '.md',
            typeLabel: 'Markdown',
        });
        expect(toastServiceMock.show).toHaveBeenCalledWith(
            'Arquivo sem tipo permitido: sem_extensao, programa.exe',
            'error'
        );
    });

    it('deve enviar os arquivos selecionados usando o id retornado ao salvar a tarefa', () => {
        const fixture = TestBed.createComponent(Task);
        const component = fixture.componentInstance;
        component.project = new Project(10, 'Organize project', 'Desc');
        fixture.detectChanges();

        const file1 = new File(['# Notas'], 'notas.md', { type: 'text/markdown' });
        const file2 = new File(['{"a":1}'], 'config.json', { type: 'application/json' });
        component.onFilesSelected({
            target: { files: [file1, file2], value: '' },
        } as unknown as Event);

        const modalMock = { fechar: vi.fn() };
        component.form.patchValue({ name: 'Tarefa com anexos', description: 'Detalhes' });
        component.salvar(modalMock);

        expect(taskServiceMock.saveTask).toHaveBeenCalledWith('Tarefa com anexos', 'Detalhes', 1, 10);
        expect(taskServiceMock.uploadFiles).toHaveBeenCalledWith(42, [file1, file2], 'md');
        expect(component.selectedFiles().length).toBe(0);
    });

    it('deve listar arquivos no card task-card--todo e baixar ao pressionar sem abrir o modal de status', () => {
        const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
        const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

        const fixture = TestBed.createComponent(Task);
        const component = fixture.componentInstance;
        const openSpy = vi.spyOn(component, 'open');
        fixture.detectChanges();

        const fileBtn = fixture.nativeElement.querySelector('.task-card--todo .task-file-btn') as HTMLButtonElement;
        expect(fileBtn).not.toBeNull();
        expect(fileBtn.textContent).toContain('notas.md');

        fileBtn.click();

        expect(taskServiceMock.downloadFile).toHaveBeenCalledWith(7);
        expect(openSpy).not.toHaveBeenCalled();

        createObjectURLSpy.mockRestore();
        revokeObjectURLSpy.mockRestore();
    });

    it('deve adicionar a extensão extraída ao nome do arquivo no download quando o nome vier sem extensão', () => {
        const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
        const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

        const originalCreateElement = document.createElement.bind(document);
        let downloadedName = '';
        const createElementSpy = vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
            const el = originalCreateElement(tagName);
            if (tagName === 'a') {
                vi.spyOn(el as HTMLAnchorElement, 'click').mockImplementation(() => {
                    downloadedName = (el as HTMLAnchorElement).download;
                });
            }
            return el;
        });

        taskServiceMock.downloadFile.mockReturnValue(
            of({
                body: new Blob(['{"ok":true}'], { type: 'application/json' }),
                headers: { get: () => null },
            })
        );

        const fixture = TestBed.createComponent(Task);
        const component = fixture.componentInstance;
        fixture.detectChanges();

        component.downloadFile(new Event('click'), { id: 7, name: 'config', tipo: 'json' });
        expect(downloadedName).toBe('config.json');

        component.downloadFile(new Event('click'), { id: 8, name: 'dados' });
        expect(downloadedName).toBe('dados.json');

        createElementSpy.mockRestore();
        createObjectURLSpy.mockRestore();
        revokeObjectURLSpy.mockRestore();
    });

    it('deve exibir a extensão junto ao nome Arquivo #id quando a API não retornar nome com extensão', () => {
        taskServiceMock.getFilesByTask.mockImplementation((idTask: number) =>
            idTask === 1 ? of([{ id: 9, tipo: 'pdf' }]) : of([])
        );

        const fixture = TestBed.createComponent(Task);
        fixture.detectChanges();

        const fileBtn = fixture.nativeElement.querySelector('.task-card--todo .task-file-btn') as HTMLButtonElement;
        expect(fileBtn.textContent?.trim()).toContain('Arquivo #9.pdf');
    });

    it('deve exibir botão Editar nas colunas A fazer e Em Progresso, preencher editForm e atualizar tarefa + arquivo', () => {
        taskServiceMock.getFilesByTask.mockImplementation((idTask: number) =>
            idTask === 2 ? of([{ id: 15, nome: 'doc.md' }]) : of([])
        );

        const fixture = TestBed.createComponent(Task);
        const component = fixture.componentInstance;
        const openSpy = vi.spyOn(component, 'open');
        fixture.detectChanges();

        const todoEditBtn = fixture.nativeElement.querySelector('.task-card--todo .task-edit-btn') as HTMLButtonElement;
        expect(todoEditBtn).not.toBeNull();
        expect(fixture.nativeElement.querySelector('.task-card--done .task-edit-btn')).toBeNull();

        todoEditBtn.click();
        fixture.detectChanges();
        expect(openSpy).not.toHaveBeenCalled();
        expect(component.editForm.value).toEqual({
            id: 1,
            name: 'Tarefa A',
            description: 'Desc A',
            idCategory: 1,
            status: Status.Start,
        });

        const editBtn = fixture.nativeElement.querySelector('.task-card--progress .task-edit-btn') as HTMLButtonElement;
        expect(editBtn).not.toBeNull();

        editBtn.click();
        fixture.detectChanges();

        expect(openSpy).not.toHaveBeenCalled();
        expect(component.editForm.value).toEqual({
            id: 2,
            name: 'Tarefa B',
            description: 'Desc B',
            idCategory: 1,
            status: Status.Make,
        });

        const novoArquivo = new File(['# atualizado'], 'novo-arquivo.md', { type: 'text/markdown' });
        component.onReplaceFileSelected(
            { target: { files: [novoArquivo], value: '' } } as unknown as Event,
            15
        );

        component.editForm.patchValue({
            name: 'Novo título',
            description: 'Nova descrição',
            idCategory: 2,
            status: 1,
        });

        const modalMock = { fechar: vi.fn() };
        component.saveEdit(modalMock);

        expect(modalMock.fechar).toHaveBeenCalled();
        expect(taskServiceMock.updateTask).toHaveBeenCalledWith(2, 'Novo título', 'Nova descrição', 2, 1);
        expect(taskServiceMock.updateFile).toHaveBeenCalledWith(15, novoArquivo);
    });
});
