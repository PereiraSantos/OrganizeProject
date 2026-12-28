import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';

import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import { Router, RouterModule } from '@angular/router';
import { SessionService } from '../../services/session.service';
import { DashboardNavigationService } from '../../services/dashboard-navigation.service';

@Component({
    selector: 'app-home',
    imports: [
        MatSidenavModule,
        MatToolbarModule,
        MatListModule,
        MatIconModule,
        MatButtonModule,
        RouterModule,
    ],
    templateUrl: './home.html',
    styleUrl: './home.css',
})
export class Home {
    static readonly MOBILE_BREAKPOINT = '(max-width: 749.98px)';

    private readonly router = inject(Router);
    private readonly session = inject(SessionService);
    private readonly breakpointObserver = inject(BreakpointObserver);
    private readonly dashboardNavigation = inject(DashboardNavigationService);

    readonly isSmallScreen = signal(false);
    readonly isSidenavOpen = signal(true);
    readonly sidenavMode = computed<'over' | 'side'>(() =>
        this.isSmallScreen() ? 'over' : 'side'
    );

    constructor() {
        this.breakpointObserver
            .observe(Home.MOBILE_BREAKPOINT)
            .pipe(takeUntilDestroyed())
            .subscribe(({ matches }) => {
                this.isSmallScreen.set(matches);
                this.isSidenavOpen.set(!matches);
            });
    }

    toggleSidenav(): void {
        this.isSidenavOpen.update((open) => !open);
    }

    onOpenedChange(opened: boolean): void {
        this.isSidenavOpen.set(opened);
    }

    onNavItemClick(): void {
        if (this.isSmallScreen()) {
            this.isSidenavOpen.set(false);
        }
    }

    onProjectsNavClick(): void {
        this.dashboardNavigation.notifyShowProjects();
        this.onNavItemClick();
    }

    handleClick(): void {
        this.session.clear();
        this.router.navigate(['login']);
    }
}