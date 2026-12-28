import { TestBed } from '@angular/core/testing';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';

import { Home } from './home';
import { SessionService } from '../../services/session.service';
import { DashboardNavigationService } from '../../services/dashboard-navigation.service';

describe('Home (menu lateral)', () => {
    let breakpoint$: BehaviorSubject<BreakpointState>;
    let breakpointObserverMock: { observe: ReturnType<typeof vi.fn> };
    let sessionMock: { clear: ReturnType<typeof vi.fn> };

    async function setup(isSmallScreen: boolean) {
        breakpoint$ = new BehaviorSubject<BreakpointState>({
            matches: isSmallScreen,
            breakpoints: { [Home.MOBILE_BREAKPOINT]: isSmallScreen },
        });
        breakpointObserverMock = {
            observe: vi.fn().mockReturnValue(breakpoint$.asObservable()),
        };
        sessionMock = { clear: vi.fn() };

        await TestBed.configureTestingModule({
            imports: [Home],
            providers: [
                provideRouter([]),
                { provide: BreakpointObserver, useValue: breakpointObserverMock },
                { provide: SessionService, useValue: sessionMock },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(Home);
        fixture.detectChanges();
        return { fixture, component: fixture.componentInstance };
    }

    it('deve iniciar com o menu fechado e modo "over" em telas menores que 750px', async () => {
        const { component } = await setup(true);

        expect(breakpointObserverMock.observe).toHaveBeenCalledWith(Home.MOBILE_BREAKPOINT);
        expect(component.isSmallScreen()).toBe(true);
        expect(component.isSidenavOpen()).toBe(false);
        expect(component.sidenavMode()).toBe('over');
    });

    it('deve iniciar com o menu aberto e modo "side" em telas >= 750px', async () => {
        const { component } = await setup(false);

        expect(component.isSmallScreen()).toBe(false);
        expect(component.isSidenavOpen()).toBe(true);
        expect(component.sidenavMode()).toBe('side');
    });

    it('deve expandir e fechar o menu ao chamar toggleSidenav', async () => {
        const { component } = await setup(true);

        expect(component.isSidenavOpen()).toBe(false);

        component.toggleSidenav();
        expect(component.isSidenavOpen()).toBe(true);

        component.toggleSidenav();
        expect(component.isSidenavOpen()).toBe(false);
    });

    it('deve fechar o menu ao clicar em um item de navegação em tela pequena', async () => {
        const { component } = await setup(true);
        component.toggleSidenav();
        expect(component.isSidenavOpen()).toBe(true);

        component.onNavItemClick();
        expect(component.isSidenavOpen()).toBe(false);
    });

    it('deve manter o menu aberto ao clicar em um item de navegação em tela grande', async () => {
        const { component } = await setup(false);
        expect(component.isSidenavOpen()).toBe(true);

        component.onNavItemClick();
        expect(component.isSidenavOpen()).toBe(true);
    });

    it('deve reagir ao redimensionamento da tela cruzando 750px', async () => {
        const { component } = await setup(false);
        expect(component.isSidenavOpen()).toBe(true);
        expect(component.sidenavMode()).toBe('side');

        breakpoint$.next({
            matches: true,
            breakpoints: { [Home.MOBILE_BREAKPOINT]: true },
        });
        expect(component.isSidenavOpen()).toBe(false);
        expect(component.sidenavMode()).toBe('over');

        breakpoint$.next({
            matches: false,
            breakpoints: { [Home.MOBILE_BREAKPOINT]: false },
        });
        expect(component.isSidenavOpen()).toBe(true);
        expect(component.sidenavMode()).toBe('side');
    });

    it('deve exibir o botão de expandir na top-toolbar apenas quando o menu estiver fechado', async () => {
        const { fixture, component } = await setup(false);
        const el = fixture.nativeElement as HTMLElement;

        expect(el.querySelector('.top-toolbar button')).toBeNull();

        component.toggleSidenav();
        fixture.detectChanges();
        expect(el.querySelector('.top-toolbar button')).not.toBeNull();
    });

    it('deve limpar sessão e navegar para login ao sair', async () => {
        const { component } = await setup(false);
        const router = TestBed.inject(Router);
        const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

        component.handleClick();

        expect(sessionMock.clear).toHaveBeenCalled();
        expect(navigateSpy).toHaveBeenCalledWith(['login']);
    });

    it('deve notificar retorno para projetos ao clicar em Projetos no menu lateral', async () => {
        const { component } = await setup(true);
        const dashboardNav = TestBed.inject(DashboardNavigationService);
        const spy = vi.spyOn(dashboardNav, 'notifyShowProjects');

        component.toggleSidenav();
        expect(component.isSidenavOpen()).toBe(true);

        component.onProjectsNavClick();

        expect(spy).toHaveBeenCalled();
        expect(component.isSidenavOpen()).toBe(false);
    });
});
