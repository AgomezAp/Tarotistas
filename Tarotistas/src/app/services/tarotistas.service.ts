import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, catchError, Observable, tap } from 'rxjs';
export interface Tarotista {
  id?: number;
  nombre: string;
  email?: string;
  edad?: number;
  experiencia?: number;
  estado: 'online' | 'offline';
  cantidad_consultas: number;
  precio: number;
  calificacion: number;
  cantidad_calificaciones: number;
  foto_perfil?: string;
  phoneNumberMaestro?: string;
  pais?: string;
  ciudad?: string;
  especialidades?: string;
  descripcion?: string;
  disponibilidad?: string;
  idiomas?: string;
}

@Injectable({
  providedIn: 'root',
})
export class TarotistasService {
  private readonly apiUrl = 'http://localhost:3010/api/tarotistas';
  private tarotistasSubject = new BehaviorSubject<Tarotista[]>([]);
  public tarotistas$ = this.tarotistasSubject.asObservable();

  constructor(private http: HttpClient) {}

  // 🔥 HEADERS PARA LAS PETICIONES

  /**
   * 🔥 CARGAR TODOS LOS TAROTISTAS
   */
  async loadTarotistas(): Promise<void> {
    try {
      const tarotistas = await this.getTarotistas().toPromise();
      this.tarotistasSubject.next(tarotistas || []);
    } catch (error) {
      console.error('Error cargando tarotistas:', error);
      throw error;
    }
  }

  /**
   * 🔥 OBTENER TODOS LOS TAROTISTAS
   */
  getTarotistas(): Observable<Tarotista[]> {
    return this.http.get<Tarotista[]>(`${this.apiUrl}/obtener`); // ✅ Cambio aquí
  }

  /**
   * 🔥 OBTENER UN TAROTISTA POR ID
   */
  getTarotistaById(id: number): Observable<Tarotista> {
    return this.http.get<Tarotista>(`${this.apiUrl}/${id}`);
  }

  /**
   * 🔥 CREAR NUEVO TAROTISTA
   * Nota: Basado en las rutas del backend, parece ser GET /crear
   */
  createTarotista(tarotista: Omit<Tarotista, 'id'>): Observable<Tarotista> {
    // 🔥 SIN headers manuales - el interceptor los agrega automáticamente
    return this.http.post<Tarotista>(`${this.apiUrl}/crear`, tarotista);
  }

  /**
   * 🔥 ACTUALIZAR TAROTISTA
   */
  updateTarotista(
    id: number,
    tarotista: Partial<Tarotista>
  ): Observable<Tarotista> {
    // 🔥 SIN headers manuales
    return this.http.put<Tarotista>(
      `${this.apiUrl}/actualizar/${id}`,
      tarotista
    );
  }

  /**
   * 🔥 ELIMINAR TAROTISTA
   */
  deleteTarotista(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }

  /**
   * 🔥 CAMBIAR ESTADO (online/offline)
   */
  cambiarEstado(
    id: number,
    estado: 'online' | 'offline'
  ): Observable<{ message: string; tarotista: Tarotista }> {
    // 🔥 SIN headers manuales
    return this.http.patch<{ message: string; tarotista: Tarotista }>(
      `${this.apiUrl}/${id}/estado`,
      { estado }
    );
  }

  /**
   * 🔥 CALIFICAR TAROTISTA
   */
  calificarTarotista(
    id: number,
    calificacion: number
  ): Observable<{ message: string; tarotista: Tarotista }> {
    return this.http.post<{ message: string; tarotista: Tarotista }>(
      `${this.apiUrl}/${id}/calificar`,
      { calificacion }
    );
  }

  subirFoto(
    id: number,
    archivo: File
  ): Observable<{ message: string; data: any }> {
    console.log('📤 Subiendo foto para tarotista:', id);
    console.log(
      '📁 Archivo seleccionado:',
      archivo.name,
      archivo.size,
      archivo.type
    );

    const formData = new FormData();
    formData.append('foto', archivo);

    // 🔥 No agregar headers manuales para FormData - el interceptor los agrega
    return this.http
      .post<{ message: string; data: any }>(
        `${this.apiUrl}/${id}/foto`,
        formData
      )
      .pipe(
        tap((response) => {
          console.log('✅ Foto subida exitosamente:', response);
        }),
        catchError((error) => {
          console.error('❌ Error subiendo foto:', error);
          throw error;
        })
      );
  }
  obtenerUrlFotoDirecta(tarotista: Tarotista): string {
    if (tarotista.foto_perfil && tarotista.foto_perfil.trim() !== '') {
      return `http://localhost:3010${tarotista.foto_perfil}`;
    }
    return '/logo.png';
  }
  /**
   * 🔥 ELIMINAR FOTO DE TAROTISTA
   */
  eliminarFoto(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}/foto`);
  }

  /**
   * 🔥 OBTENER URL DE FOTO
   */
  obtenerUrlFoto(id: number): string {
    return `${this.apiUrl}/${id}/foto`;
  }

  /**
   * 🔥 REFRESCAR LISTA DE TAROTISTAS
   */
  refreshTarotistas(): void {
    this.loadTarotistas();
  }

  /**
   * 🔥 OBTENER ESTADÍSTICAS
   */
  async getEstadisticas(): Promise<{
    total: number;
    online: number;
    offline: number;
    promedioCalificacion: number;
    totalConsultas: number;
    ingresosPotenciales: number;
  }> {
    try {
      const tarotistas = await this.getTarotistas().toPromise();

      if (!tarotistas || tarotistas.length === 0) {
        return {
          total: 0,
          online: 0,
          offline: 0,
          promedioCalificacion: 0,
          totalConsultas: 0,
          ingresosPotenciales: 0,
        };
      }

      const stats = {
        total: tarotistas.length,
        online: tarotistas.filter((t) => t.estado === 'online').length,
        offline: tarotistas.filter((t) => t.estado === 'offline').length,
        promedioCalificacion:
          tarotistas.reduce((sum, t) => sum + t.calificacion, 0) /
          tarotistas.length,
        totalConsultas: tarotistas.reduce(
          (sum, t) => sum + t.cantidad_consultas,
          0
        ),
        ingresosPotenciales: tarotistas.reduce(
          (sum, t) => sum + t.precio * t.cantidad_consultas,
          0
        ),
      };

      return stats;
    } catch (error) {
      console.error('Error obteniendo estadísticas:', error);
      throw error;
    }
  }

  /**
   * 🔥 BÚSQUEDA Y FILTRADO
   */
  buscarTarotistas(filtros: {
    nombre?: string;
    estado?: string;
    precioMin?: number;
    precioMax?: number;
    calificacionMin?: number;
    pais?: string;
    especialidad?: string;
  }): Observable<Tarotista[]> {
    const params = new URLSearchParams();

    Object.entries(filtros).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    return this.http.get<Tarotista[]>(`${this.apiUrl}/buscar?${params}`);
  }

  /**
   * 🔥 EXPORTAR DATOS
   */
  exportarDatos(formato: 'json' | 'csv' = 'json'): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/exportar?formato=${formato}`, {
      responseType: 'blob',
    });
  }

  /**
   * 🔥 VALIDACIONES
   */
  validarTarotista(tarotista: Partial<Tarotista>): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!tarotista.nombre || tarotista.nombre.trim().length === 0) {
      errors.push('El nombre es obligatorio');
    }

    if (tarotista.precio !== undefined && tarotista.precio <= 0) {
      errors.push('El precio debe ser mayor a 0');
    }

    if (tarotista.email && !this.validarEmail(tarotista.email)) {
      errors.push('El email no tiene un formato válido');
    }

    if (
      tarotista.phoneNumberMaestro &&
      !this.validarTelefono(tarotista.phoneNumberMaestro)
    ) {
      errors.push('El teléfono no tiene un formato válido');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * 🔥 VALIDAR EMAIL
   */
  private validarEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * 🔥 VALIDAR TELÉFONO
   */
  private validarTelefono(telefono: string): boolean {
    const telefonoRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return telefonoRegex.test(telefono.replace(/\s/g, ''));
  }

  /**
   * 🔥 OBTENER TAROTISTAS PAGINADOS
   */
  getTarotistasPaginados(
    pagina: number = 1,
    limite: number = 10,
    filtros?: any
  ): Observable<{
    tarotistas: Tarotista[];
    total: number;
    pagina: number;
    limite: number;
    totalPaginas: number;
  }> {
    const params = new URLSearchParams();
    params.append('pagina', pagina.toString());
    params.append('limite', limite.toString());

    if (filtros) {
      Object.entries(filtros).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
    }

    return this.http.get<{
      tarotistas: Tarotista[];
      total: number;
      pagina: number;
      limite: number;
      totalPaginas: number;
    }>(`${this.apiUrl}/paginados?${params}`);
  }

  /**
   * 🔥 MANEJAR ERRORES
   */
  manejarError(error: any): string {
    if (error.error && error.error.message) {
      return error.error.message;
    }

    if (error.status === 404) {
      return 'Recurso no encontrado';
    }

    if (error.status === 500) {
      return 'Error interno del servidor';
    }

    if (error.status === 0) {
      return 'No se pudo conectar con el servidor';
    }

    return 'Error desconocido';
  }

  /**
   * 🔥 HELPERS ADICIONALES
   */

  /**
   * Obtener tarotistas por estado
   */
  getTarotistasPorEstado(
    estado: 'online' | 'offline'
  ): Observable<Tarotista[]> {
    return this.http.get<Tarotista[]>(
      `${this.apiUrl}/obtener?estado=${estado}`
    );
  }

  /**
   * Obtener tarotistas con mejor calificación
   */
  getTopTarotistas(limite: number = 10): Observable<Tarotista[]> {
    return this.http.get<Tarotista[]>(
      `${this.apiUrl}/obtener?orderBy=calificacion&limit=${limite}`
    );
  }

  /**
   * Buscar tarotistas por nombre
   */
  buscarPorNombre(nombre: string): Observable<Tarotista[]> {
    return this.http.get<Tarotista[]>(
      `${this.apiUrl}/obtener?search=${encodeURIComponent(nombre)}`
    );
  }

  /**
   * Obtener imagen de tarotista como blob
   */
  obtenerImagenTarotista(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/foto`, {
      responseType: 'blob',
    });
  }

  /**
   * 🔥 MÉTODOS PARA ESTADÍSTICAS AVANZADAS
   */

  /**
   * Calcular ingresos por tarotista
   */
  calcularIngresosPorTarotista(tarotista: Tarotista): number {
    return tarotista.precio * tarotista.cantidad_consultas;
  }

  /**
   * Obtener tarotista con más consultas
   */
  getTarotistaMasConsultas(tarotistas: Tarotista[]): Tarotista | null {
    if (!tarotistas.length) return null;
    return tarotistas.reduce((max, current) =>
      current.cantidad_consultas > max.cantidad_consultas ? current : max
    );
  }

  /**
   * Obtener tarotista con mejor calificación
   */
  getTarotistaMejorCalificacion(tarotistas: Tarotista[]): Tarotista | null {
    if (!tarotistas.length) return null;
    return tarotistas.reduce((max, current) =>
      current.calificacion > max.calificacion ? current : max
    );
  }

  /**
   * Calcular estadísticas por país
   */
  getEstadisticasPorPais(tarotistas: Tarotista[]): {
    [pais: string]: { total: number; online: number; offline: number };
  } {
    const stats: {
      [pais: string]: { total: number; online: number; offline: number };
    } = {};

    tarotistas.forEach((t) => {
      const pais = t.pais || 'Sin especificar';
      if (!stats[pais]) {
        stats[pais] = { total: 0, online: 0, offline: 0 };
      }
      stats[pais].total++;
      if (t.estado === 'online') {
        stats[pais].online++;
      } else {
        stats[pais].offline++;
      }
    });

    return stats;
  }

  /**
   * 🔥 MÉTODOS DE UTILIDAD
   */

  /**
   * Formatear precio en pesos colombianos
   */
  formatearPrecio(precio: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(precio);
  }

  /**
   * Validar si un tarotista está disponible
   */
  estaDisponible(tarotista: Tarotista): boolean {
    return tarotista.estado === 'online';
  }

  /**
   * Obtener color por calificación
   */
  getColorPorCalificacion(calificacion: number): string {
    if (calificacion >= 4.5) return '#10b981'; // Verde
    if (calificacion >= 4.0) return '#f59e0b'; // Amarillo
    if (calificacion >= 3.0) return '#f97316'; // Naranja
    return '#ef4444'; // Rojo
  }

  /**
   * Generar slug para URL amigable
   */
  generarSlug(nombre: string, apellido?: string): string {
    const texto = `${nombre} ${apellido || ''}`.trim();
    return texto
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * 🔥 CACHE Y OPTIMIZACIÓN
   */
  private cache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

  /**
   * Obtener datos del cache
   */
  private getFromCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data as T;
    }
    this.cache.delete(key);
    return null;
  }

  /**
   * Guardar en cache
   */
  private setCache(key: string, data: any): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  /**
   * Limpiar cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * 🔥 MÉTODO PARA DEBUGGING
   */
  debug(): void {
    console.log('🔮 TarotistasService Debug Info:');
    console.log('📊 Total tarotistas:', this.tarotistasSubject.value.length);
    console.log('🌐 API URL:', this.apiUrl);
    console.log('💾 Cache size:', this.cache.size);
    console.log('📋 Current tarotistas:', this.tarotistasSubject.value);
  }
}
