import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'bienvenida',
    pathMatch: 'full',
  },
  {
    path: 'bienvenida',
    loadComponent: () =>
      import('./components/tarotistas/tarotistas.component').then(
        (m) => m.TarotistasComponent
      ),
  },
  {
    path: 'pdf/:tipoPdf',
    loadComponent: () =>
      import('./components/pdf-reader/pdf-reader.component').then(
        (m) => m.PdfReaderComponent
      ),
  },
  {
    path: 'admin/login',
    loadComponent: () =>
      import('./components/admin/login/login.component').then(
        (m) => m.LoginComponent
      ),
  },
  {
    path: 'admin/administrador',
    loadComponent: () =>
      import('./components/admin/administrador/administrador.component').then(
        (m) => m.AdministradorComponent
      ),
    canActivate: [authGuard],
  },
];
