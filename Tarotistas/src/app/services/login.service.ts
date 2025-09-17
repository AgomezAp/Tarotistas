import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
interface LoginResponse {
  message: string;
  token: string;
  usuario: {
    id: number;
    correo: string;
  };
}

interface LoginData {
  correo: string;
  contrasena: string;
}
@Injectable({
  providedIn: 'root',
})
export class LoginService {
  private backendUrl = 'http://localhost:3010';

  // Observable para el estado de carga
  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  /**
   * Realizar login
   */
  async login(correo: string, contrasena: string): Promise<LoginResponse> {
    this.loadingSubject.next(true);

    try {
      const loginData: LoginData = {
        correo,
        contrasena: contrasena,
      };

      console.log('🔑 Intentando login con:', { correo });
      console.log('📤 Payload completo enviado al backend:', loginData); // ✅ AGREGAR ESTA LÍNEA

      const response = await this.http
        .post<LoginResponse>(`${this.backendUrl}/api/usuarios/login`, loginData)
        .toPromise();

      if (!response) {
        throw new Error('No se recibió respuesta del servidor');
      }

      return response;
    } catch (error: any) {
      console.error('❌ Error completo:', error); // ✅ AGREGAR ESTA LÍNEA
      console.error('❌ Error response:', error.error); // ✅ AGREGAR ESTA LÍNEA
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  /**
   * Guardar datos de sesión
   */
  saveSession(token: string, usuario: any): void {
    localStorage.setItem('authToken', token);
    localStorage.setItem('userData', JSON.stringify(usuario));
    console.log('✅ Sesión guardada correctamente');
  }

  /**
   * Redirigir al administrador
   */
  redirectToAdmin(): void {
    console.log('🔄 Redirigiendo al panel administrativo...');
    this.router.navigate(['/admin/administrador']);
  }

  /**
   * Obtener token actual
   */
  getToken(): string | null {
    return localStorage.getItem('authToken');
  }

  /**
   * Obtener datos del usuario
   */
  getUserData(): any | null {
    const userData = localStorage.getItem('userData');
    return userData ? JSON.parse(userData) : null;
  }

  /**
   * Verificar si el usuario está logueado
   */
  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      // Verificar si el token no ha expirado
      const payload = JSON.parse(atob(token.split('.')[1]));
      const now = Date.now() / 1000;
      return payload.exp > now;
    } catch (error) {
      console.error('Error verificando token:', error);
      return false;
    }
  }

  /**
   * Cerrar sesión
   */
  logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    console.log('🔓 Sesión cerrada');
    this.router.navigate(['/login']);
  }

  /**
   * Validar formato de email
   */
  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Manejar errores HTTP
   */
  handleHttpError(error: any): string {
    console.error('❌ Error HTTP:', error);

    if (error.status === 401) {
      return 'Credenciales incorrectas';
    } else if (error.status === 400) {
      return 'Datos incompletos o incorrectos';
    } else if (error.status === 500) {
      return 'Error del servidor, intenta más tarde';
    } else if (error.status === 0) {
      return 'Error de conexión, verifica que el servidor esté ejecutándose';
    } else {
      return 'Error de conexión, verifica tu internet';
    }
  }
}
