import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService, LoginResponse } from '../../../services/auth.service';
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnDestroy {
  // Datos del formulario - mantener los nombres originales para el UI
  correo: string = '';
  contrasena: string = '';

  // Estados
  isLoading: boolean = false;
  errorMessage: string = '';
  showPassword: boolean = false;
  successMessage: string = '';

  // URL de retorno para después del login
  returnUrl: string = '/';

  // Subscriptions para limpiar
  private authSubscription?: Subscription;

  constructor(
    private authService: AuthService, // 🔥 CAMBIO: Usar AuthService
    private router: Router,
    private route: ActivatedRoute // 🔥 NUEVO: Para obtener returnUrl
  ) {
    // Obtener la URL de retorno si existe
    this.returnUrl =
      this.route.snapshot.queryParams['returnUrl'] || '/admin/administrador';

    // Verificar si ya está logueado
    this.checkIfAlreadyLoggedIn();
  }

  ngOnDestroy(): void {
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
  }

  /**
   * Verificar si el usuario ya está logueado
   */
  private checkIfAlreadyLoggedIn(): void {
    if (this.authService.isAuthenticated()) {
      console.log('👤 Usuario ya autenticado, redirigiendo...');
      this.router.navigateByUrl(this.returnUrl);
    }
  }

  /**
   * Manejar el submit del formulario
   */
  async onSubmit(): Promise<void> {
    // Limpiar mensajes previos
    this.errorMessage = '';
    this.successMessage = '';

    // Validaciones básicas
    if (!this.correo || !this.contrasena) {
      this.errorMessage = 'Por favor completa todos los campos';
      return;
    }

    if (!this.validateEmail(this.correo)) {
      this.errorMessage = 'Por favor ingresa un correo válido';
      return;
    }

    this.isLoading = true;

    try {
      // 🔥 CAMBIO: Usar el nuevo AuthService con los campos correctos
      this.authSubscription = this.authService
        .login(this.correo, this.contrasena)
        .subscribe({
          next: (response: LoginResponse) => {
            console.log('✅ Login exitoso:', response);

            // Mostrar mensaje de éxito
            this.successMessage =
              '¡Bienvenido! Acceso administrativo autorizado';

            // Pequeño delay para mostrar el mensaje antes de redirigir
            setTimeout(() => {
              // 🔥 CAMBIO: Navegar a la URL de retorno
              this.router.navigateByUrl(this.returnUrl).then((success) => {
                if (success) {
                  console.log('✅ Redirección exitosa a:', this.returnUrl);
                } else {
                  console.error('❌ Error en la redirección - verificar rutas');
                  // Fallback: ir a admin por defecto
                  this.router.navigate(['/admin/administrador']);
                }
              });
            }, 1000);
          },
          error: (error: any) => {
            console.error('❌ Error en login:', error);
            this.errorMessage = this.getErrorMessage(error);
            this.isLoading = false;
          },
          complete: () => {
            this.isLoading = false;
          },
        });
    } catch (error: any) {
      console.error('❌ Error inesperado:', error);
      this.errorMessage = 'Error inesperado. Por favor intenta de nuevo.';
      this.isLoading = false;
    }
  }

  /**
   * Validar formato de email
   */
  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Obtener mensaje de error amigable
   */
  private getErrorMessage(error: any): string {
    if (error.status === 401) {
      return 'Credenciales incorrectas. Verifica tu correo y contraseña.';
    } else if (error.status === 400) {
      return error.error?.message || 'Datos de entrada inválidos.';
    } else if (error.status === 500) {
      return 'Error del servidor. Por favor intenta más tarde.';
    } else if (error.status === 0) {
      return 'Error de conexión. Verifica tu conexión a internet.';
    } else {
      return (
        error.error?.message || 'Error inesperado. Por favor intenta de nuevo.'
      );
    }
  }

  /**
   * Alternar visibilidad de contraseña
   */
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  /**
   * Limpiar formulario
   */
  clearForm(): void {
    this.correo = '';
    this.contrasena = '';
    this.errorMessage = '';
    this.successMessage = '';
  }

  /**
   * Obtener el ícono del ojo según el estado
   */
  getPasswordToggleIcon(): string {
    return this.showPassword ? '👁️' : '👁️‍🗨️';
  }

  /**
   * Obtener texto del botón según el estado
   */
  getSubmitButtonText(): string {
    if (this.isLoading) {
      return 'Iniciando sesión...';
    } else if (this.successMessage) {
      return 'Redirigiendo...';
    } else {
      return 'Iniciar Sesión';
    }
  }
}
