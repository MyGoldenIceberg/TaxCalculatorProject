import { Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';

@Component({
  standalone: true,
  selector: 'app-public-shell',
  imports: [RouterOutlet, RouterLink, MatToolbarModule, MatButtonModule],
  template: `
    <mat-toolbar color="primary">
      <span>Income Tax Calculator</span>
      <span class="spacer"></span>
      <a mat-button routerLink="/">Calculator</a>
      <a mat-button routerLink="/results-page">Results</a>
      <a mat-button routerLink="/login">Admin</a>
    </mat-toolbar>

    <main class="content">
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .content {
      padding: 24px;
    }
    .spacer {
      flex: 1 1 auto;
    }
  `]
})
export default class PublicShell {}
