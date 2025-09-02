import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../modules/auth/auth.service';

@Component({
  standalone: true,
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, MatToolbarModule, MatButtonModule],
  template: `
    <mat-toolbar color="primary">
      <span>Admin – Tax Bands</span>
      <span class="spacer"></span>
      <a mat-button routerLink="/admin/bands">Bands</a>
      <button mat-button (click)="logout()">Logout</button>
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
export default class AdminShell {
  private auth = inject(AuthService);

  logout() {
    this.auth.logout();
  }
}
