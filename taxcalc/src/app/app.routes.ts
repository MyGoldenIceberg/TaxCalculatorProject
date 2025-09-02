import { Routes } from '@angular/router';
import PublicShell from './shared/public/public-shell';
import AdminShell from './shared/admin/admin-shell.component';
import { TaxCalculator } from './modules/calculator/tax-calculator/tax-calculator';
import { ResultsPage } from './modules/calculator/results-page/results-page';
import { BandsList } from './modules/admin/bands-list/bands-list';
import { NewBandsUpsertComponent } from './modules/admin/new-bands-upsert/new-bands-upsert';
import { Login } from './modules/auth/login/login';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
    {
        path: '',
        component: PublicShell,
        children: [
        { path: 'tax-calculator', component: TaxCalculator },
        { path: 'results-page', component: ResultsPage },
        { path: '', redirectTo: 'tax-calculator', pathMatch: 'full' }
        ]
    },
    {
        path: 'admin',
        component: AdminShell,
        children: [
            { path: 'bands', component: BandsList, canActivate: [authGuard] },
            { path: 'bands/new', component: NewBandsUpsertComponent, canActivate: [authGuard] },
            { path: '', redirectTo: 'bands', pathMatch: 'full' }
        ]
    },
    {
        path: 'login', component: Login
    }
  
];
