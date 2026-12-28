import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';

import { TaskService } from './task.service';
import { SessionService } from './session.service';
import { environment } from '../../environments/environment';

describe('TaskService', () => {
    let service: TaskService;
    let httpMock: HttpTestingController;
    let sessionMock: { getToken: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        sessionMock = { getToken: vi.fn().mockReturnValue('meu-token-jwt') };

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                TaskService,
                { provide: SessionService, useValue: sessionMock },
            ],
        });

        service = TestBed.inject(TaskService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('deve enviar arquivos via POST /api/arquivo/upload/:id?tipo=... com campo arquivo e Bearer token', () => {
        const files = [
            new File(['# notas'], 'notas.md', { type: 'text/markdown' }),
            new File(['{}'], 'dados.json', { type: 'application/json' }),
        ];

        service.uploadFiles(1, files, 'md').subscribe();

        const req = httpMock.expectOne(`${environment.apiUrl}/api/arquivo/upload/1?tipo=md`);
        expect(req.request.method).toBe('POST');
        expect(req.request.headers.get('Authorization')).toBe('Bearer meu-token-jwt');
        expect(req.request.headers.has('Content-Type')).toBe(false);
        expect(req.request.body).toBeInstanceOf(FormData);

        const uploaded = (req.request.body as FormData).getAll('arquivo') as File[];
        expect(uploaded.length).toBe(2);
        expect(uploaded.map((f) => f.name)).toEqual(['notas.md', 'dados.json']);

        req.flush({ ok: true });
    });

    it('deve listar arquivos de uma tarefa via GET /api/arquivo/task/:idTask', () => {
        const mockFiles = [{ id: 1, nome: 'notas.md' }];
        let response: any[] = [];

        service.getFilesByTask(10).subscribe((res) => (response = res));

        const req = httpMock.expectOne(`${environment.apiUrl}/api/arquivo/task/10`);
        expect(req.request.method).toBe('GET');
        expect(req.request.headers.get('Authorization')).toBe('Bearer meu-token-jwt');

        req.flush(mockFiles);
        expect(response).toEqual(mockFiles);
    });

    it('deve baixar arquivo via GET /api/arquivo/:id/download com responseType blob e Bearer token', () => {
        const blob = new Blob(['conteudo'], { type: 'text/markdown' });
        let receivedBlob: Blob | null = null;

        service.downloadFile(1).subscribe((res) => {
            receivedBlob = res.body;
        });

        const req = httpMock.expectOne(`${environment.apiUrl}/api/arquivo/1/download`);
        expect(req.request.method).toBe('GET');
        expect(req.request.headers.get('Authorization')).toBe('Bearer meu-token-jwt');
        expect(req.request.responseType).toBe('blob');

        req.flush(blob, {
            headers: { 'Content-Disposition': 'attachment; filename="notas.md"' },
        });
        expect(receivedBlob).toBeTruthy();
    });

    it('deve atualizar tarefa via PUT /api/task/:id com JSON e Bearer token', () => {
        service.updateTask(1, 'Novo título', 'Nova descrição', 2, 1).subscribe();

        const req = httpMock.expectOne(`${environment.apiUrl}/api/task/1`);
        expect(req.request.method).toBe('PUT');
        expect(req.request.headers.get('Authorization')).toBe('Bearer meu-token-jwt');
        expect(req.request.headers.get('Content-Type')).toBe('application/json');
        expect(req.request.body).toEqual({
            name: 'Novo título',
            description: 'Nova descrição',
            idCategory: 2,
            status: 1,
        });

        req.flush({ ok: true });
    });

    it('deve atualizar arquivo via PUT /api/arquivo/:id com FormData campo arquivo e Bearer token', () => {
        const novoArquivo = new File(['# novo'], 'novo-arquivo.md', { type: 'text/markdown' });

        service.updateFile(1, novoArquivo).subscribe();

        const req = httpMock.expectOne(`${environment.apiUrl}/api/arquivo/1`);
        expect(req.request.method).toBe('PUT');
        expect(req.request.headers.get('Authorization')).toBe('Bearer meu-token-jwt');
        expect(req.request.headers.has('Content-Type')).toBe(false);
        expect(req.request.body).toBeInstanceOf(FormData);

        const sent = (req.request.body as FormData).get('arquivo') as File;
        expect(sent.name).toBe('novo-arquivo.md');

        req.flush({ ok: true });
    });
});
