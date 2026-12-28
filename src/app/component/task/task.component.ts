import { ChangeDetectionStrategy, Component, computed, Input, OnInit, output, signal } from "@angular/core";
import { forkJoin, Observable } from "rxjs";
import { ModalComponent } from "../modal/modal.component";
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from "@angular/forms";
import { Job } from "./job";
import { Status } from "./status_enum";
import { inject } from '@angular/core';
import { Category } from "../category/category";
import { CategoryService } from "../../services/catergory.service";
import { ToastService } from "../../services/toast.service";
import { TaskService } from "../../services/task.service";
import { Project } from "../../dashboard/project";
import { Color } from "../category/color";
import { CommonModule } from "@angular/common";

@Component({
    selector: 'app-task',
    imports: [FormsModule, ModalComponent, ReactiveFormsModule, CommonModule],
    templateUrl: './task.component.html',
    styleUrl: './task.component.css',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class Task implements OnInit {
    @Input() project?: Project;
    readonly back = output<void>();

    private toastService = inject(ToastService);

    constructor(private categoryService: CategoryService, private taskService: TaskService, public fb: FormBuilder) { }

    form!: FormGroup;
    editForm!: FormGroup;

    start = Status.Start;
    make = Status.Make;
    finish = Status.Finish;

    jobs = signal<Job[]>([]);
    categorys = signal<Category[]>([]);

    readonly allowedFileTypes: Record<string, string> = {
        '.pdf': 'PDF',
        '.doc': 'Word',
        '.docx': 'Word',
        '.xls': 'Excel',
        '.xlsx': 'Excel',
        '.txt': 'Texto',
        '.md': 'Markdown',
        '.json': 'JSON',
        '.csv': 'CSV',
        '.png': 'PNG',
        '.jpg': 'JPG',
        '.jpeg': 'JPG',
        '.zip': 'ZIP',
    };

    readonly acceptedExtensions = Object.keys(this.allowedFileTypes).join(',');

    selectedFiles = signal<{ file: File; extension: string; typeLabel: string }[]>([]);
    taskFiles = signal<Record<number, { id: number; name: string; tipo?: string }[]>>({});
    editingTaskId = signal<number | null>(null);
    pendingFileReplacements = signal<Record<number, File>>({});
    editNewFiles = signal<{ file: File; extension: string; typeLabel: string }[]>([]);

    private readonly mimeToExtension: Record<string, string> = {
        'application/pdf': '.pdf',
        'application/msword': '.doc',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
        'application/vnd.ms-excel': '.xls',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
        'text/plain': '.txt',
        'text/markdown': '.md',
        'application/json': '.json',
        'text/csv': '.csv',
        'image/png': '.png',
        'image/jpeg': '.jpg',
        'application/zip': '.zip',
        'application/x-zip-compressed': '.zip',
    };

    colors = <Color[]>([
        new Color(0, '#DC143C', false),
        new Color(1, '#ffff25', false),
        new Color(2, '#00FF7F', false),
        new Color(3, '#FFA500', false),
        new Color(4, '#6A5ACD', false),
    ]);

    categorySelected: number = 1;

    ngOnInit(): void {
        this.initForm();
        this.getcategorys();
        this.getTasks();
    }

    initForm() {
        this.form = this.fb.group({
            id: ['', []],
            name: ['', [Validators.required, Validators.maxLength(1000)]],
            description: ['', [Validators.required, Validators.maxLength(1000)]],
        });

        this.editForm = this.fb.group({
            id: [null, []],
            name: ['', [Validators.required, Validators.maxLength(1000)]],
            description: ['', [Validators.required, Validators.maxLength(1000)]],
            idCategory: [1, [Validators.required]],
            status: [Status.Make, [Validators.required]],
        });
    }

    getTasks() {
        this.taskService.getTaks(this.project?.id ?? -1).subscribe({
            next: (response) => {
                this.createList(response);
            },
            error: (error) => {
                this.toastService.show('Erro ao buscar tarefas!', 'error');
            }
        });
    }

    getcategorys() {
        this.categoryService.getCategorys().subscribe({
            next: (response) => {
                this.createListCategory(response);
            },
            error: (error) => {
                this.toastService.show('Usuário ou senha inválidos!', 'error');
            }
        });
    }

    createList(list: any[]) {
        this.jobs.update(item => []);
        this.taskFiles.set({});

        for (const job of list) {
            const created = new Job(job['id'], job['name'], job['description'], job['id_category'], job['id_project'], job['status']);
            this.jobs.update(lista => [...lista, created]);
            this.loadTaskFiles(created.id);
        }
    }

    loadTaskFiles(idTask: number) {
        this.taskService.getFilesByTask(idTask).subscribe({
            next: (files) => {
                const normalized = (Array.isArray(files) ? files : []).map((f: any) => {
                    const rawName = f?.nome ?? f?.name ?? f?.nome_original ?? f?.originalName ?? f?.filename ?? `Arquivo #${f?.id}`;
                    const rawTipo = (f?.tipo ?? f?.extensao ?? f?.extension ?? '').toString().replace(/^\./, '').toLowerCase();
                    const extFromPath = this.extractFileExtension(f?.caminho ?? f?.path ?? f?.url ?? '');
                    const extFromName = this.extractFileExtension(rawName);
                    const resolvedExt = extFromName || (rawTipo ? `.${rawTipo}` : null) || extFromPath;
                    const tipo = rawTipo || (resolvedExt ? resolvedExt.replace(/^\./, '') : undefined);
                    const displayName = !extFromName && resolvedExt ? `${rawName}${resolvedExt}` : rawName;

                    return {
                        id: Number(f?.id),
                        name: displayName,
                        tipo,
                    };
                });
                this.taskFiles.update((current) => ({ ...current, [idTask]: normalized }));
            },
            error: () => {
                this.taskFiles.update((current) => ({ ...current, [idTask]: [] }));
            }
        });
    }

    getTaskFiles(idTask: number): { id: number; name: string; tipo?: string }[] {
        return this.taskFiles()[idTask] ?? [];
    }

    downloadFile(event: Event, file: { id: number; name: string; tipo?: string }) {
        event.stopPropagation();
        this.taskService.downloadFile(file.id).subscribe({
            next: (response) => {
                const blob = response.body;
                if (!blob) return;

                const contentDisposition = response.headers?.get('Content-Disposition') ?? '';
                const contentType = (blob.type || response.headers?.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
                const baseName = this.extractFilenameFromHeader(contentDisposition) || file.name;
                const filename = this.ensureFileExtension(baseName, file, contentType);

                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = filename;
                link.click();
                URL.revokeObjectURL(url);
            },
            error: () => {
                this.toastService.show('Erro ao baixar arquivo!', 'error');
            }
        });
    }

    private ensureFileExtension(
        filename: string,
        file: { name: string; tipo?: string },
        contentType: string
    ): string {
        if (this.extractFileExtension(filename)) {
            return filename;
        }

        const extFromTipo = file.tipo ? `.${file.tipo.replace(/^\./, '').toLowerCase()}` : null;
        const extFromName = this.extractFileExtension(file.name);
        const extFromMime = this.mimeToExtension[contentType] ?? null;
        const resolvedExt = extFromTipo || extFromName || extFromMime;

        return resolvedExt ? `${filename}${resolvedExt}` : filename;
    }

    private extractFilenameFromHeader(contentDisposition: string): string | null {
        const utf8Match = /filename\*=UTF-8''([^;\n]+)/i.exec(contentDisposition);
        if (utf8Match?.[1]) {
            return decodeURIComponent(utf8Match[1]);
        }
        const match = /filename="?([^";\n]+)"?/i.exec(contentDisposition);
        return match?.[1] ?? null;
    }

    createListCategory(list: any[]) {
        this.categorys.update(item => []);
        this.categorySelected = 1;

        for (const category of list) {
            this.categorys.update(item => [...item, new Category(category['id'], category['name'], category['color'])]);
        }
    }

    onChange(valor: number) {
        this.categorySelected = valor;
    }

    extractFileExtension(fileName: string): string | null {
        const lastDot = fileName.lastIndexOf('.');
        if (lastDot <= 0 || lastDot === fileName.length - 1) {
            return null;
        }
        return fileName.slice(lastDot).toLowerCase();
    }

    onFilesSelected(event: Event) {
        const input = event.target as HTMLInputElement;
        if (!input.files || input.files.length === 0) {
            return;
        }

        const incoming = Array.from(input.files);
        const validEntries: { file: File; extension: string; typeLabel: string }[] = [];
        const rejectedNames: string[] = [];

        for (const file of incoming) {
            const extension = this.extractFileExtension(file.name);
            const typeLabel = extension ? this.allowedFileTypes[extension] : undefined;

            if (!extension || !typeLabel) {
                rejectedNames.push(file.name);
                continue;
            }

            validEntries.push({ file, extension, typeLabel });
        }

        if (rejectedNames.length > 0) {
            this.toastService.show(
                `Arquivo sem tipo permitido: ${rejectedNames.join(', ')}`,
                'error'
            );
        }

        if (validEntries.length > 0) {
            this.selectedFiles.update((current) => {
                const existingKeys = new Set(current.map((item) => `${item.file.name}-${item.file.size}`));
                const unique = validEntries.filter(
                    (entry) => !existingKeys.has(`${entry.file.name}-${entry.file.size}`)
                );
                return [...current, ...unique];
            });
        }

        input.value = '';
    }

    removeFile(index: number) {
        this.selectedFiles.update((current) => current.filter((_, i) => i !== index));
    }

    formatFileSize(bytes: number): string {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    open(modal: any, item: Job) {
        modal.abrir()
        this.form.setValue({
            id: item.id.toString(),
            name: item.name,
            description: item.description,
        });

    }

    openEdit(event: Event, modal: any, item: Job) {
        event.stopPropagation();
        this.editingTaskId.set(item.id);
        this.pendingFileReplacements.set({});
        this.editNewFiles.set([]);
        this.editForm.setValue({
            id: item.id,
            name: item.name,
            description: item.description,
            idCategory: item.idCategory,
            status: item.status,
        });
        modal.abrir();
    }

    onReplaceFileSelected(event: Event, fileId: number) {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;

        const extension = this.extractFileExtension(file.name);
        const typeLabel = extension ? this.allowedFileTypes[extension] : undefined;

        if (!extension || !typeLabel) {
            this.toastService.show(`Arquivo sem tipo permitido: ${file.name}`, 'error');
            input.value = '';
            return;
        }

        this.pendingFileReplacements.update((current) => ({ ...current, [fileId]: file }));
        input.value = '';
    }

    clearReplacement(fileId: number) {
        this.pendingFileReplacements.update((current) => {
            const next = { ...current };
            delete next[fileId];
            return next;
        });
    }

    onEditNewFilesSelected(event: Event) {
        const input = event.target as HTMLInputElement;
        if (!input.files || input.files.length === 0) return;

        const incoming = Array.from(input.files);
        const validEntries: { file: File; extension: string; typeLabel: string }[] = [];
        const rejectedNames: string[] = [];

        for (const file of incoming) {
            const extension = this.extractFileExtension(file.name);
            const typeLabel = extension ? this.allowedFileTypes[extension] : undefined;

            if (!extension || !typeLabel) {
                rejectedNames.push(file.name);
                continue;
            }

            validEntries.push({ file, extension, typeLabel });
        }

        if (rejectedNames.length > 0) {
            this.toastService.show(`Arquivo sem tipo permitido: ${rejectedNames.join(', ')}`, 'error');
        }

        if (validEntries.length > 0) {
            this.editNewFiles.update((current) => {
                const existingKeys = new Set(current.map((item) => `${item.file.name}-${item.file.size}`));
                const unique = validEntries.filter(
                    (entry) => !existingKeys.has(`${entry.file.name}-${entry.file.size}`)
                );
                return [...current, ...unique];
            });
        }

        input.value = '';
    }

    removeEditNewFile(index: number) {
        this.editNewFiles.update((current) => current.filter((_, i) => i !== index));
    }

    saveEdit(modal: any) {
        if (!this.editForm.valid) return;

        const taskId = Number(this.editForm.value.id);
        const name = this.editForm.value.name;
        const description = this.editForm.value.description;
        const idCategory = Number(this.editForm.value.idCategory);
        const status = Number(this.editForm.value.status);
        const replacements = Object.entries(this.pendingFileReplacements());
        const newFiles = [...this.editNewFiles()];

        modal.fechar();

        this.taskService.updateTask(taskId, name, description, idCategory, status).subscribe({
            next: () => {
                const fileRequests: Observable<any>[] = replacements.map(([fileId, file]) =>
                    this.taskService.updateFile(Number(fileId), file)
                );

                if (newFiles.length > 0) {
                    const tipo = newFiles[0].extension.replace(/^\./, '');
                    fileRequests.push(
                        this.taskService.uploadFiles(taskId, newFiles.map((i) => i.file), tipo)
                    );
                }

                if (fileRequests.length > 0) {
                    forkJoin(fileRequests).subscribe({
                        next: () => {
                            this.toastService.show('Tarefa e arquivos atualizados com sucesso!', 'info');
                            this.finishEdit();
                        },
                        error: () => {
                            this.toastService.show('Tarefa atualizada, mas erro ao atualizar arquivos!', 'error');
                            this.finishEdit();
                        }
                    });
                } else {
                    this.toastService.show('Tarefa atualizada com sucesso!', 'info');
                    this.finishEdit();
                }
            },
            error: () => {
                this.toastService.show('Erro ao atualizar tarefa!', 'error');
            }
        });
    }

    private finishEdit() {
        this.editingTaskId.set(null);
        this.pendingFileReplacements.set({});
        this.editNewFiles.set([]);
        this.getcategorys();
        this.getTasks();
    }

    salvar(modal: any) {
        if (this.form.valid) {
            const selectedEntries = [...this.selectedFiles()];
            const filesToUpload = selectedEntries.map((item) => item.file);
            const tipo = selectedEntries[0]?.extension.replace(/^\./, '');
            modal.fechar();
            this.taskService.saveTask(this.form.value.name, this.form.value.description, this.categorySelected, this.project?.id!).subscribe({
                next: (response) => {
                    const taskId = this.extractTaskId(response);

                    if (filesToUpload.length > 0 && taskId !== null) {
                        this.taskService.uploadFiles(taskId, filesToUpload, tipo).subscribe({
                            next: () => {
                                this.toastService.show('Tarefa e arquivos salvos com sucesso!', 'info');
                                this.finishSave();
                            },
                            error: () => {
                                this.toastService.show('Tarefa salva, mas erro ao enviar arquivos!', 'error');
                                this.finishSave();
                            }
                        });
                    } else {
                        this.toastService.show('Tarefa salva com sucesso!', 'info');
                        this.finishSave();
                    }
                },
                error: (error) => {
                    this.toastService.show('Projetos ou senha inválidos!', 'error');
                }
            });
        }
    }

    private extractTaskId(response: any): number | null {
        const rawId = typeof response === 'number'
            ? response
            : (response?.id ?? response?.data?.id ?? response?.task?.id);
        const parsed = Number(rawId);
        return Number.isFinite(parsed) && rawId !== null && rawId !== undefined && rawId !== '' ? parsed : null;
    }

    private finishSave() {
        this.getcategorys();
        this.getTasks();
        this.resetForm();
    }

    update(modal: any) {
        const select = document.getElementById('status-select') as HTMLInputElement;
        modal.fechar();

        this.taskService.updateStatus(parseInt(this.form.value.id), parseInt(select.value), this.form.value.description).subscribe({
            next: (response) => {
                this.toastService.show('Status atualizado com sucesso!', 'info');

                this.getcategorys();
                this.getTasks();
                this.resetForm();
            },
            error: (error) => {
                this.toastService.show('erro ao atualizar status', 'error');
            }
        });
    }


    getStart = computed(() => this.jobs().filter((n) => n.status === Status.Start));

    getMake = computed(() => this.jobs().filter((n) => n.status === Status.Make));

    getFinish = computed(() => this.jobs().filter((n) => n.status === Status.Finish));

    getCategoryName(id: number): string {
        let result = this.categorys().filter((n) => n.id === id);
        if (result.length > 0) return result[0].name
        return '';
    }

    getStyle(id: number) {
        return {
            border: '0.8px solid ' + this.colors[id].cor,
        };
    }

    resetForm() {
        this.form.get('id')!.reset();
        this.form.get('name')!.reset();
        this.form.get('description')!.reset();
        this.selectedFiles.set([]);
    }


}