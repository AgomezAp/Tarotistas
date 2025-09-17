import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  Tarotista,
  TarotistasService,
} from '../../../services/tarotistas.service';
import { LoginService } from '../../../services/login.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-administrador',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './administrador.component.html',
  styleUrl: './administrador.component.css',
})
export class AdministradorComponent implements OnInit, OnDestroy {
  Math = Math;

  // 🔥 DATOS PRINCIPALES
  tarotistas: Tarotista[] = [];
  tarotistasOriginales: Tarotista[] = [];
  tarotistasFiltered: Tarotista[] = [];

  // 🔥 ESTADOS DE LA APLICACIÓN
  isLoading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';

  // 🔥 CONTROL DE MODALES
  showCreateModal: boolean = false;
  showEditModal: boolean = false;
  showDeleteModal: boolean = false;
  showStatsModal: boolean = false;
  showImageModal: boolean = false;
  showRatingModal: boolean = false;

  // 🔥 TAROTISTA SELECCIONADO
  selectedTarotista: Tarotista | null = null;

  // 🔥 FORMULARIOS
  tarotistaForm!: FormGroup;
  searchForm!: FormGroup;

  // 🔥 FILTROS Y BÚSQUEDA
  searchTerm: string = '';
  filtroEstado: string = 'todos';
  filtrosPais: string[] = [];
  filtrosEspecialidad: string[] = [];

  // 🔥 PAGINACIÓN
  paginaActual: number = 1;
  tamanoPagina: number = 10;
  tamanosPagina: number[] = [5, 10, 15, 20, 25];
  total: number = 0;

  // 🔥 ORDENAMIENTO
  ordenActual: string = 'nombre';
  direccionOrden: 'asc' | 'desc' = 'asc';

  // 🔥 MANEJO DE ARCHIVOS
  archivoSeleccionado: File | null = null;
  previsualizacionImagen: string | null = null;
  subiendo: boolean = false;

  // 🔥 ESTADÍSTICAS
  stats = {
    total: 0,
    online: 0,
    offline: 0,
    promedioCalificacion: 0,
    totalConsultas: 0,
    ingresosPotenciales: 0,
  };

  // 🔥 CALIFICACIÓN
  calificacionTemporal: number = 0;

  // 🔥 SUBSCRIPCIONES
  private subscription = new Subscription();

  constructor(
    private tarotistasService: TarotistasService,
    private loginService: LoginService
  ) {
    this.initializeForms();
  }

  ngOnInit(): void {
    this.loadDashboardData();
    this.subscribeToTarotistas();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  // 🔥 ===============================
  // 🔥 INICIALIZACIÓN
  // 🔥 ===============================

  /**
   * Inicializar formularios
   */
  private initializeForms(): void {
    this.tarotistaForm = new FormGroup({
      nombre: new FormControl('', [
        Validators.required,
        Validators.minLength(2),
      ]),

      email: new FormControl('', [Validators.email]),
      edad: new FormControl('', [Validators.min(18), Validators.max(100)]),
      experiencia: new FormControl('', [Validators.min(0)]),
      precio: new FormControl('', [Validators.required, Validators.min(0.01)]),
      estado: new FormControl('offline'),
      phoneNumberMaestro: new FormControl(''),
      pais: new FormControl(''),
      ciudad: new FormControl(''),
      especialidades: new FormControl(''),
      descripcion: new FormControl(''),
      disponibilidad: new FormControl(''),
      idiomas: new FormControl(''),
    });

    this.searchForm = new FormGroup({
      termino: new FormControl(''),
      estado: new FormControl('todos'),
      precioMin: new FormControl(''),
      precioMax: new FormControl(''),
      calificacionMin: new FormControl(''),
      pais: new FormControl(''),
      especialidad: new FormControl(''),
    });
  }

  /**
   * Cargar datos del dashboard
   */
  async loadDashboardData(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      await this.tarotistasService.loadTarotistas();
      this.showSuccessMessage('Dashboard cargado correctamente');
    } catch (error) {
      this.showErrorMessage('Error cargando datos del dashboard');
      console.error('Error:', error);
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Suscribirse a cambios en tarotistas
   */
  private subscribeToTarotistas(): void {
    this.subscription.add(
      this.tarotistasService.tarotistas$.subscribe((tarotistas) => {
        this.tarotistas = tarotistas;
        this.tarotistasOriginales = [...tarotistas];
        this.aplicarFiltros();
        this.calculateStats();
        this.actualizarInfoPaginacion();
      })
    );
  }

  // 🔥 ===============================
  // 🔥 ESTADÍSTICAS
  // 🔥 ===============================

  /**
   * Calcular estadísticas
   */
  calculateStats(): void {
    this.stats.total = this.tarotistas.length;
    this.stats.online = this.tarotistas.filter(
      (t) => t.estado === 'online'
    ).length;
    this.stats.offline = this.tarotistas.filter(
      (t) => t.estado === 'offline'
    ).length;

    if (this.tarotistas.length > 0) {
      this.stats.promedioCalificacion =
        this.tarotistas.reduce((sum, t) => sum + t.calificacion, 0) /
        this.tarotistas.length;

      this.stats.totalConsultas = this.tarotistas.reduce(
        (sum, t) => sum + t.cantidad_consultas,
        0
      );

      this.stats.ingresosPotenciales = this.tarotistas.reduce(
        (sum, t) => sum + t.precio * t.cantidad_consultas,
        0
      );
    }
  }

  // 🔥 ===============================
  // 🔥 FILTROS Y BÚSQUEDA
  // 🔥 ===============================

  /**
   * Aplicar filtros
   */
  aplicarFiltros(): void {
    let resultado = [...this.tarotistasOriginales];

    // Filtro por búsqueda
    if (this.searchTerm.trim()) {
      resultado = this.filtrarPorBusqueda(resultado, this.searchTerm);
    }

    // Filtro por estado
    if (this.filtroEstado !== 'todos') {
      resultado = resultado.filter((t) => t.estado === this.filtroEstado);
    }

    this.tarotistasFiltered = resultado;
    this.aplicarOrdenamiento();
    this.paginaActual = 1; // Resetear a primera página
  }

  /**
   * Filtrar por búsqueda
   */
  private filtrarPorBusqueda(
    tarotistas: Tarotista[],
    termino: string
  ): Tarotista[] {
    if (!termino.trim()) return tarotistas;

    const terminoLower = termino.toLowerCase();
    return tarotistas.filter(
      (t) =>
        t.nombre.toLowerCase().includes(terminoLower) ||
        t.email?.toLowerCase().includes(terminoLower) ||
        t.phoneNumberMaestro?.includes(termino) ||
        t.pais?.toLowerCase().includes(terminoLower) ||
        t.ciudad?.toLowerCase().includes(terminoLower) ||
        t.especialidades?.toLowerCase().includes(terminoLower)
    );
  }

  /**
   * Ejecutar búsqueda
   */
  onSearch(): void {
    this.aplicarFiltros();
  }

  /**
   * Cambiar filtro de estado
   */
  onFilterChange(): void {
    this.aplicarFiltros();
  }

  /**
   * Limpiar filtros
   */
  limpiarFiltros(): void {
    this.searchTerm = '';
    this.filtroEstado = 'todos';
    this.searchForm.reset();
    this.aplicarFiltros();
  }

  // 🔥 ===============================
  // 🔥 ORDENAMIENTO
  // 🔥 ===============================

  /**
   * Ordenar por campo
   */
  ordenarPor(campo: string): void {
    if (this.ordenActual === campo) {
      this.direccionOrden = this.direccionOrden === 'asc' ? 'desc' : 'asc';
    } else {
      this.ordenActual = campo;
      this.direccionOrden = 'asc';
    }
    this.aplicarOrdenamiento();
  }

  /**
   * Aplicar ordenamiento
   */
  private aplicarOrdenamiento(): void {
    this.tarotistasFiltered.sort((a, b) => {
      const valorA = (a as any)[this.ordenActual];
      const valorB = (b as any)[this.ordenActual];

      if (this.direccionOrden === 'asc') {
        return valorA > valorB ? 1 : -1;
      } else {
        return valorA < valorB ? 1 : -1;
      }
    });
  }

  // 🔥 ===============================
  // 🔥 PAGINACIÓN
  // 🔥 ===============================

  /**
   * Obtener tarotistas paginados
   */
  get tarotistasPagenados(): Tarotista[] {
    const inicio = (this.paginaActual - 1) * this.tamanoPagina;
    const fin = inicio + this.tamanoPagina;
    return this.tarotistasFiltered.slice(inicio, fin);
  }

  /**
   * Obtener total de páginas
   */
  get totalPaginas(): number {
    return Math.ceil(this.tarotistasFiltered.length / this.tamanoPagina);
  }

  /**
   * Cambiar tamaño de página
   */
  cambiarTamanoPagina(event: any): void {
    this.tamanoPagina = parseInt(event.target.value);
    this.paginaActual = 1;
    this.actualizarInfoPaginacion();
  }

  /**
   * Ir a página anterior
   */
  paginaAnterior(): void {
    if (this.paginaActual > 1) {
      this.paginaActual--;
      this.actualizarInfoPaginacion();
    }
  }

  /**
   * Ir a página siguiente
   */
  paginaSiguiente(): void {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual++;
      this.actualizarInfoPaginacion();
    }
  }

  /**
   * Ir a página específica
   */
  irAPagina(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas) {
      this.paginaActual = pagina;
      this.actualizarInfoPaginacion();
    }
  }

  /**
   * Actualizar información de paginación
   */
  private actualizarInfoPaginacion(): void {
    this.total = this.tarotistasFiltered.length;
  }

  // 🔥 ===============================
  // 🔥 MODALES
  // 🔥 ===============================

  /**
   * Abrir modal de crear
   */
  openCreateModal(): void {
    this.resetForm();
    this.showCreateModal = true;
  }

  /**
   * Abrir modal de editar
   */
  openEditModal(tarotista: Tarotista): void {
    this.selectedTarotista = tarotista;
    this.tarotistaForm.patchValue(tarotista);
    this.showEditModal = true;
  }

  /**
   * Abrir modal de eliminar
   */
  openDeleteModal(tarotista: Tarotista): void {
    this.selectedTarotista = tarotista;
    this.showDeleteModal = true;
  }

  /**
   * Abrir modal de estadísticas
   */
  openStatsModal(): void {
    this.showStatsModal = true;
  }

  /**
   * Abrir modal de imagen
   */
  openImageModal(tarotista: Tarotista): void {
    this.selectedTarotista = tarotista;
    this.showImageModal = true;
  }

  /**
   * Abrir modal de calificación
   */
  openRatingModal(tarotista: Tarotista): void {
    this.selectedTarotista = tarotista;
    this.calificacionTemporal = 0;
    this.showRatingModal = true;
  }

  /**
   * Cerrar todos los modales
   */
  closeModals(): void {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showDeleteModal = false;
    this.showStatsModal = false;
    this.showImageModal = false;
    this.showRatingModal = false;
    this.selectedTarotista = null;
    this.archivoSeleccionado = null;
    this.previsualizacionImagen = null;
    this.calificacionTemporal = 0;
    this.resetForm();
  }

  // 🔥 ===============================
  // 🔥 OPERACIONES CRUD
  // 🔥 ===============================

  /**
   * Crear tarotista
   */
  async createTarotista(): Promise<void> {
    if (!this.tarotistaForm.valid) {
      this.showErrorMessage('Por favor completa todos los campos requeridos');
      return;
    }

    const formData = this.tarotistaForm.value;
    const validacion = this.tarotistasService.validarTarotista(formData);

    if (!validacion.valid) {
      this.showErrorMessage(validacion.errors.join(', '));
      return;
    }

    this.isLoading = true;
    try {
      await this.tarotistasService.createTarotista(formData).toPromise();
      this.showSuccessMessage('Tarotista creado exitosamente');
      this.closeModals();
      this.tarotistasService.refreshTarotistas();
    } catch (error: any) {
      const mensaje = this.tarotistasService.manejarError(error);
      this.showErrorMessage(mensaje);
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Actualizar tarotista
   */
  async updateTarotista(): Promise<void> {
    if (!this.selectedTarotista || !this.tarotistaForm.valid) {
      this.showErrorMessage('Datos inválidos');
      return;
    }

    const formData = this.tarotistaForm.value;
    const validacion = this.tarotistasService.validarTarotista(formData);

    if (!validacion.valid) {
      this.showErrorMessage(validacion.errors.join(', '));
      return;
    }

    this.isLoading = true;
    try {
      await this.tarotistasService
        .updateTarotista(this.selectedTarotista.id!, formData)
        .toPromise();
      this.showSuccessMessage('Tarotista actualizado exitosamente');
      this.closeModals();
      this.tarotistasService.refreshTarotistas();
    } catch (error: any) {
      const mensaje = this.tarotistasService.manejarError(error);
      this.showErrorMessage(mensaje);
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Eliminar tarotista
   */
  async deleteTarotista(): Promise<void> {
    if (!this.selectedTarotista?.id) return;

    this.isLoading = true;
    try {
      await this.tarotistasService
        .deleteTarotista(this.selectedTarotista.id)
        .toPromise();
      this.showSuccessMessage('Tarotista eliminado exitosamente');
      this.closeModals();
      this.tarotistasService.refreshTarotistas();
    } catch (error: any) {
      const mensaje = this.tarotistasService.manejarError(error);
      this.showErrorMessage(mensaje);
    } finally {
      this.isLoading = false;
    }
  }

  // 🔥 ===============================
  // 🔥 OPERACIONES ESPECIALES
  // 🔥 ===============================

  /**
   * Cambiar estado
   */
  async toggleEstado(tarotista: Tarotista): Promise<void> {
    const nuevoEstado = tarotista.estado === 'online' ? 'offline' : 'online';

    try {
      await this.tarotistasService
        .cambiarEstado(tarotista.id!, nuevoEstado)
        .toPromise();
      this.showSuccessMessage(`Estado cambiado a ${nuevoEstado}`);
      this.tarotistasService.refreshTarotistas();
    } catch (error: any) {
      const mensaje = this.tarotistasService.manejarError(error);
      this.showErrorMessage(mensaje);
    }
  }

  /**
   * Calificar tarotista
   */
  async calificarTarotista(calificacion: number): Promise<void> {
    if (!this.selectedTarotista?.id) {
      this.showErrorMessage('No se ha seleccionado un tarotista válido');
      return;
    }

    try {
      await this.tarotistasService
        .calificarTarotista(this.selectedTarotista.id, calificacion)
        .toPromise();
      this.showSuccessMessage(
        `Tarotista calificado con ${calificacion} estrellas`
      );
      this.closeModals();
      this.tarotistasService.refreshTarotistas();
    } catch (error: any) {
      const mensaje = this.tarotistasService.manejarError(error);
      this.showErrorMessage(mensaje);
    }
  }

  /**
   * Establecer calificación temporal
   */
  setCalificacion(calificacion: number): void {
    this.calificacionTemporal = calificacion;
  }

  // 🔥 ===============================
  // 🔥 MANEJO DE IMÁGENES
  // 🔥 ===============================

  /**
   * Archivo seleccionado
   */
  onArchivoSeleccionado(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validar tipo de archivo
      if (!file.type.startsWith('image/')) {
        this.showErrorMessage(
          'Por favor selecciona un archivo de imagen válido'
        );
        return;
      }

      // Validar tamaño (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.showErrorMessage('El archivo no puede ser mayor a 5MB');
        return;
      }

      this.archivoSeleccionado = file;

      // Crear previsualización
      const reader = new FileReader();
      reader.onload = (e) => {
        this.previsualizacionImagen = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  /**
   * Subir imagen
   */
  async subirImagen(): Promise<void> {
    if (!this.archivoSeleccionado || !this.selectedTarotista?.id) {
      this.showErrorMessage('No se ha seleccionado archivo o tarotista');
      return;
    }

    console.log('🔍 DEBUG: Subiendo imagen...');
    console.log('👤 Tarotista ID:', this.selectedTarotista.id);
    console.log(
      '📁 Archivo:',
      this.archivoSeleccionado.name,
      this.archivoSeleccionado.size
    );
    console.log('🔑 Token:', !!localStorage.getItem('authToken'));

    this.subiendo = true;

    try {
      const resultado = await this.tarotistasService
        .subirFoto(this.selectedTarotista.id, this.archivoSeleccionado)
        .toPromise();

      console.log('✅ Imagen subida:', resultado);
      this.showSuccessMessage('Imagen subida correctamente');
      this.closeModals();
      this.tarotistasService.refreshTarotistas();
    } catch (error: any) {
      console.error('❌ Error completo:', error);

      // Mejor manejo de errores específicos
      if (error.status === 401) {
        this.showErrorMessage(
          'No tienes autorización. Inicia sesión nuevamente.'
        );
      } else if (error.status === 413) {
        this.showErrorMessage('El archivo es demasiado grande. Máximo 5MB.');
      } else if (error.status === 400) {
        this.showErrorMessage(
          'Formato de archivo inválido. Solo se permiten imágenes.'
        );
      } else {
        const mensaje = this.tarotistasService.manejarError(error);
        this.showErrorMessage(mensaje);
      }
    } finally {
      this.subiendo = false;
    }
  }

  /**
   * Eliminar imagen
   */
  async eliminarImagen(): Promise<void> {
    if (!this.selectedTarotista?.id) {
      this.showErrorMessage('No se ha seleccionado un tarotista válido');
      return;
    }

    try {
      await this.tarotistasService
        .eliminarFoto(this.selectedTarotista.id)
        .toPromise();
      this.showSuccessMessage('Imagen eliminada correctamente');
      this.tarotistasService.refreshTarotistas();
    } catch (error: any) {
      const mensaje = this.tarotistasService.manejarError(error);
      this.showErrorMessage(mensaje);
    }
  }

  /**
   * Obtener URL de imagen
   */
  obtenerUrlImagen(tarotista: Tarotista): string {
    console.log('🖼️ Obteniendo URL para:', {
      id: tarotista.id,
      nombre: tarotista.nombre,
      foto_perfil: tarotista.foto_perfil,
    });

    if (!tarotista?.id) {
      console.log('❌ No hay ID de tarotista');
      return '/logo.png';
    }

    // 🔥 USAR DIRECTAMENTE LA URL ESTÁTICA
    if (tarotista.foto_perfil && tarotista.foto_perfil.trim() !== '') {
      const url = `http://localhost:3010${tarotista.foto_perfil}`;
      console.log('✅ URL estática generada:', url);
      return url;
    }

    console.log('ℹ️ Sin foto_perfil, usando imagen por defecto');
    return '/logo.png';
  }

  // 🔥 ===============================
  // 🔥 UTILIDADES
  // 🔥 ===============================

  /**
   * Resetear formulario
   */
  resetForm(): void {
    this.tarotistaForm.reset({
      estado: 'offline',
      cantidad_consultas: 0,
      calificacion: 0,
      cantidad_calificaciones: 0,
    });
  }

  /**
   * Formatear moneda
   */
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
    }).format(amount);
  }

  /**
   * Formatear calificación
   */
  formatRating(rating: number): string {
    return rating.toFixed(1);
  }

  /**
   * Obtener estrellas
   */
  getStars(rating: number): string {
    const stars = Math.round(rating);
    return '⭐'.repeat(Math.min(5, Math.max(0, stars)));
  }

  /**
   * Validar formulario
   */
  esInvalido(campo: string): boolean {
    const control = this.tarotistaForm.get(campo);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  /**
   * Obtener error
   */
  obtenerError(campo: string): string {
    const control = this.tarotistaForm.get(campo);
    if (control?.errors) {
      if (control.errors['required']) return `${campo} es requerido`;
      if (control.errors['email']) return 'Email inválido';
      if (control.errors['min'])
        return `Valor mínimo: ${control.errors['min'].min}`;
      if (control.errors['max'])
        return `Valor máximo: ${control.errors['max'].max}`;
      if (control.errors['minlength'])
        return `Mínimo ${control.errors['minlength'].requiredLength} caracteres`;
    }
    return '';
  }

  // 🔥 ===============================
  // 🔥 MENSAJES
  // 🔥 ===============================

  /**
   * Mostrar mensaje de éxito
   */
  showSuccessMessage(message: string): void {
    this.successMessage = message;
    this.errorMessage = '';
    setTimeout(() => (this.successMessage = ''), 3000);
  }

  /**
   * Mostrar mensaje de error
   */
  showErrorMessage(message: string): void {
    this.errorMessage = message;
    this.successMessage = '';
    setTimeout(() => (this.errorMessage = ''), 5000);
  }

  // 🔥 ===============================
  // 🔥 OTROS
  // 🔥 ===============================

  /**
   * Cerrar sesión
   */
  logout(): void {
    this.loginService.logout();
  }

  /**
   * Exportar datos
   */
  async exportarDatos(): Promise<void> {
    try {
      const blob = await this.tarotistasService
        .exportarDatos('json')
        .toPromise();
      const url = window.URL.createObjectURL(blob!);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tarotistas_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      this.showSuccessMessage('Datos exportados correctamente');
    } catch (error: any) {
      const mensaje = this.tarotistasService.manejarError(error);
      this.showErrorMessage(mensaje);
    }
  }
}
