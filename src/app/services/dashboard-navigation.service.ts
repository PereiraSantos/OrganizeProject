import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class DashboardNavigationService {
    private readonly showProjectsSubject = new Subject<void>();
    readonly showProjects$ = this.showProjectsSubject.asObservable();

    notifyShowProjects(): void {
        this.showProjectsSubject.next();
    }
}
