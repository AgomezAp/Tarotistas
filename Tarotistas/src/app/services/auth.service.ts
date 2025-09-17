import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
export interface User {
  id: number;
  email: string;
  nombre: string;
  role: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private baseUrl = 'http://localhost:3010/api'; // Ajusta según tu API
  private tokenKey = 'authToken';
  private userKey = 'userData';

  // BehaviorSubject para manejar el estado de autenticación
  private isLoggedInSubject = new BehaviorSubject<boolean>(this.hasToken());
  private currentUserSubject = new BehaviorSubject<User | null>(
    this.getCurrentUser()
  );

  public isLoggedIn$ = this.isLoggedInSubject.asObservable();
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  // 🔥 Login - ajustado para tu backend
  login(email: string, password: string): Observable<LoginResponse> {
    // Cambiar los nombres de los campos para coincidir con tu backend
    const loginData = {
      correo: email, // ← tu backend espera 'correo'
      contrasena: password, // ← tu backend espera 'contrasena'
    };

    return this.http
      .post<LoginResponse>(`${this.baseUrl}/usuarios/login`, loginData)
      .pipe(
        tap((response) => {
          if (response.success && response.token) {
            this.setToken(response.token);
            this.setUser(response.user);
            this.isLoggedInSubject.next(true);
            this.currentUserSubject.next(response.user);
          }
        })
      );
  }

  // Logout
  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.isLoggedInSubject.next(false);
    this.currentUserSubject.next(null);
  }

  // Obtener token
  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  // Guardar token
  private setToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
  }

  // Guardar usuario
  private setUser(user: User): void {
    localStorage.setItem(this.userKey, JSON.stringify(user));
  }

  // Obtener usuario actual
  getCurrentUser(): User | null {
    const userData = localStorage.getItem(this.userKey);
    return userData ? JSON.parse(userData) : null;
  }

  // Verificar si tiene token
  private hasToken(): boolean {
    return !!this.getToken();
  }

  // Verificar si está logueado
  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    // Verificar si el token no ha expirado
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const now = Math.floor(Date.now() / 1000);
      return payload.exp > now;
    } catch (error) {
      return false;
    }
  }

  // Obtener headers con autorización
  getAuthHeaders(): HttpHeaders {
    const token = this.getToken();
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    });
  }
}
