import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SessionService } from './session.service';

@Injectable({
    providedIn: 'root'
})
export class TaskService {
    private readonly API_URL = environment.apiUrl;

    constructor(private http: HttpClient, private session: SessionService) { }

    private get authHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.session.getToken()}`
        };
    }

    getTaks(idProject: number): Observable<any> {
        const params = new HttpParams().set('idProject', idProject);
        return this.http.get(`${this.API_URL}/api/task`, {
            params, headers: this.authHeaders
        });
    }

    saveTask(name: string, description: string, idCategory: number, idProject: number): Observable<any> {
        return this.http.post(`${this.API_URL}/api/task`, {
            name: name, description: description, idCategory: idCategory, idProject: idProject
        },
            { headers: this.authHeaders }
        );
    }

    updateTask(id: number, name: string, description: string, idCategory: number, status: number): Observable<any> {
        return this.http.put(`${this.API_URL}/api/task/${id}`, {
            name,
            description,
            idCategory,
            status,
        },
            { headers: this.authHeaders }
        );
    }

    updateFile(fileId: number, file: File): Observable<any> {
        const formData = new FormData();
        formData.append('arquivo', file, file.name);

        return this.http.put(`${this.API_URL}/api/arquivo/${fileId}`, formData, {
            headers: {
                'Authorization': `Bearer ${this.session.getToken()}`
            }
        });
    }

    uploadFiles(taskId: number, files: File[], tipo?: string): Observable<any> {
        const formData = new FormData();
        for (const file of files) {
            formData.append('arquivo', file, file.name);
        }

        const resolvedTipo = (tipo ?? this.extractTipo(files[0]?.name ?? ''))
            .replace(/^\./, '')
            .toLowerCase();

        const params = resolvedTipo ? new HttpParams().set('tipo', resolvedTipo) : undefined;

        return this.http.post(`${this.API_URL}/api/arquivo/upload/${taskId}`, formData, {
            params,
            headers: {
                'Authorization': `Bearer ${this.session.getToken()}`
            }
        });
    }

    getFilesByTask(idTask: number): Observable<any[]> {
        return this.http.get<any[]>(`${this.API_URL}/api/arquivo/task/${idTask}`, {
            headers: this.authHeaders
        });
    }

    downloadFile(fileId: number): Observable<HttpResponse<Blob>> {
        return this.http.get(`${this.API_URL}/api/arquivo/${fileId}/download`, {
            headers: {
                'Authorization': `Bearer ${this.session.getToken()}`
            },
            responseType: 'blob',
            observe: 'response'
        });
    }

    private extractTipo(fileName: string): string {
        const lastDot = fileName.lastIndexOf('.');
        if (lastDot <= 0 || lastDot === fileName.length - 1) {
            return '';
        }
        return fileName.slice(lastDot + 1).toLowerCase();
    }

    updateStatus(id: number, status: number, description: string): Observable<any> {
        return this.http.post(`${this.API_URL}/api/task` + '/status', {
            id: id,
            status: status,
            description: description
        },
            { headers: this.authHeaders }
        );
    }
}
