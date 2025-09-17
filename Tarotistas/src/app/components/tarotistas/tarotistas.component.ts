import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import {
  loadStripe,
  Stripe,
  StripeElements,
  StripePaymentElement,
} from '@stripe/stripe-js';
import { HttpClient } from '@angular/common/http';
import axios from 'axios';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TarotistasService } from '../../services/tarotistas.service';
// import { environment } from '../../environments/environmets.prod'; // 👈 Descomenta si tienes environment

gsap.registerPlugin(ScrollTrigger);

interface Tarotista {
  id: number;
  nombre: string;
  estado: string;
  cantidad_consultas: number;
  precio: number;
  calificacion: number;
  cantidad_calificaciones: number;
  foto_perfil: string;
  flipped?: boolean;
  phoneNumberMaestro?: string;
}

@Component({
  selector: 'app-tarotistas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tarotistas.component.html',
  styleUrls: ['./tarotistas.component.css'],
})
export class TarotistasComponent implements OnInit, AfterViewInit, OnDestroy {
  tarotistas: Tarotista[] = [];
  selectedTarotista: Tarotista | null = null;

  // Datos del cliente
  userData: any = null;

  showSuccessModal: boolean = false;

  // Variables de Stripe (inicialmente null - NO SE CARGAN EN ngOnInit)
  stripe: Stripe | null = null;
  elements: StripeElements | undefined;
  paymentElement: StripePaymentElement | undefined;
  clientSecret: string | null = null;

  currentTestimonial = 0;
  totalTestimonials = 4;

  loadingStep: number = 0;
  showLoadingModal: boolean = false; // ← AGREGAR ESTA LÍNEA
  // Estados del pago
  showPaymentModal: boolean = false;
  showDataModal: boolean = false;
  isProcessingPayment: boolean = false;
  paymentError: string | null = null;

  // 🔥 CLAVE DE STRIPE
  private stripePublishableKey =
    'pk_test_51ROf7V4GHJXfRNdQ8ABJKZ7NXz0H9IlQBIxcFTOa6qT55QpqRhI7NIj2VlMUibYoXEGFDXAdalMQmHRP8rp6mUW900RzRJRhlC';

  private backendUrl = 'http://localhost:3010';
  private mensajeriaUrl =
    'https://gestor-de-mesajeria-via-whatsapp-g5hc.onrender.com';

  constructor(
    private http: HttpClient,
    private router: Router,
    private tarotistasService: TarotistasService
  ) {}

  // 🚀 ngOnInit OPTIMIZADO - SIN CARGAR STRIPE
  async ngOnInit(): Promise<void> {
    console.log('🚀 Iniciando TarotistasComponent (sin cargar Stripe aún)...');

    // ✅ SOLO cargar datos del usuario
    this.loadUserDataFromStorage();

    // ✅ SOLO cargar tarotistas
    await this.loadTarotistas();

    // 🔥 Verificar pago desde URL (cargará Stripe si es necesario)
    await this.checkPaymentStatusFromURL();
  }

  ngOnDestroy(): void {
    if (this.paymentElement) {
      try {
        this.paymentElement.destroy();
      } catch {}
      this.paymentElement = undefined;
    }
  }

  // 🆕 CARGAR DATOS DEL USUARIO DESDE STORAGE
  private loadUserDataFromStorage(): void {
    console.log('🔍 Cargando datos del usuario desde sessionStorage...');
    const savedUserData = sessionStorage.getItem('userData');

    if (savedUserData) {
      try {
        const parsed = JSON.parse(savedUserData);
        this.userData = {
          nombre: parsed.nombre || '',
          apellido: parsed.apellido || '',
          email: parsed.email || '',
          telefono: parsed.telefono || '',
          fecha: parsed.fecha || '',
        };
        console.log('✅ Datos del usuario restaurados:', this.userData);
      } catch (error) {
        console.error('❌ Error al parsear datos del usuario:', error);
        this.initializeEmptyUserData();
      }
    } else {
      console.log('ℹ️ No hay datos previos del usuario');
      this.initializeEmptyUserData();
    }
  }

  private initializeEmptyUserData(): void {
    this.userData = {
      nombre: '',
      apellido: '',
      email: '',
      telefono: '',
      fecha: '',
    };
  }

  // 🆕 CARGAR TAROTISTAS
  private async loadTarotistas(): Promise<void> {
    try {
      const res = await axios.get<Tarotista[]>(
        'http://localhost:3010/api/tarotistas/obtener'
      );
      this.tarotistas = res.data.map((t) => ({ ...t, flipped: false }));
      console.log('✅ Tarotistas cargados:', this.tarotistas.length);
    } catch (error) {
      console.error('❌ Error cargando tarotistas:', error);
    }
  }

  // 🔥 CARGAR STRIPE SOLO CUANDO SE NECESITE (LAZY LOADING)
  private async loadStripeIfNeeded(): Promise<boolean> {
    if (this.stripe) {
      console.log('✅ Stripe ya está cargado');
      return true;
    }

    console.log('🔄 Cargando Stripe por primera vez...');
    try {
      this.stripe = await loadStripe(this.stripePublishableKey);

      if (!this.stripe) {
        console.error('❌ Error cargando Stripe');
        this.paymentError =
          'Error al cargar el sistema de pagos. Intenta de nuevo.';
        return false;
      }

      console.log('✅ Stripe cargado correctamente');
      return true;
    } catch (error) {
      console.error('❌ Error al cargar Stripe:', error);
      this.paymentError = 'Error al inicializar el sistema de pagos.';
      return false;
    }
  }

  // Métodos del carrusel
  nextTestimonial() {
    this.currentTestimonial =
      (this.currentTestimonial + 1) % this.totalTestimonials;
    this.updateCarousel();
  }

  prevTestimonial() {
    this.currentTestimonial =
      this.currentTestimonial === 0
        ? this.totalTestimonials - 1
        : this.currentTestimonial - 1;
    this.updateCarousel();
  }

  goToTestimonial(index: number) {
    this.currentTestimonial = index;
    this.updateCarousel();
  }

  private updateCarousel() {
    const track = document.querySelector('.testimonial-track') as HTMLElement;
    if (track) {
      const translateX = -this.currentTestimonial * 100;
      track.style.transform = `translateX(${translateX}%)`;
    }

    const dots = document.querySelectorAll('.carousel-dots .dot');
    dots.forEach((dot, index) => {
      dot.classList.toggle('active', index === this.currentTestimonial);
    });
  }

  // 🔥 VERIFICAR PAGO DESDE URL (modificado para cargar Stripe solo si hay params)
  private async checkPaymentStatusFromURL(): Promise<void> {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentIntent = urlParams.get('payment_intent');
    const paymentIntentClientSecret = urlParams.get(
      'payment_intent_client_secret'
    );

    // SOLO cargar Stripe si hay parámetros de pago en la URL
    if (paymentIntent && paymentIntentClientSecret) {
      console.log('🔍 Detectado pago en URL, cargando Stripe...');

      const stripeLoaded = await this.loadStripeIfNeeded();
      if (!stripeLoaded || !this.stripe) {
        console.error('❌ No se pudo cargar Stripe para verificar el pago');
        return;
      }

      // Verificar el pagohandlePaymentSubmit
      this.stripe
        .retrievePaymentIntent(paymentIntentClientSecret)
        .then(({ paymentIntent }) => {
          if (paymentIntent && paymentIntent.status === 'succeeded') {
            console.log('✅ Pago de tarotista confirmado desde URL');

            // Limpiar URL
            window.history.replaceState(
              {},
              document.title,
              window.location.pathname
            );

            // Enviar mensaje al backend
            this.sendMessageToBackend(paymentIntent.id);

            // Mostrar confirmación
            alert(
              '✅ Pago confirmado exitosamente! El tarotista ha sido notificado.'
            );
          }
        })
        .catch((error) => {
          console.error('Error verificando el pago de tarotista:', error);
        });
    } else {
      console.log(
        'ℹ️ No hay parámetros de pago en URL, Stripe no se cargará aún'
      );
    }
  }

  // Enviar mensaje al backend
  private sendMessageToBackend(paymentIntentId: string): void {
    if (!this.userData || !this.selectedTarotista) {
      console.log('⚠️ No hay datos suficientes para enviar mensaje automático');
      return;
    }

    const mensajePayload = {
      sessionId: '1234',
      phoneNumberCliente: this.userData.telefono,
      phoneNumberMaestro: this.selectedTarotista?.phoneNumberMaestro || 'N/A',
      nombreDelCliente: `${this.userData.nombre} ${this.userData.apellido}`,
      message: `El cliente ${this.userData.nombre} ${this.userData.apellido} (${
        this.userData.email
      }, ${this.userData.telefono}) reservó una consulta con ${
        this.selectedTarotista?.nombre
      }${
        this.userData.fecha
          ? ` para la fecha: ${this.userData.fecha}`
          : ' para hoy'
      }.`,
    };

    console.log('📤 Enviando mensaje automático desde URL:', mensajePayload);

    this.http
      .post(`${this.mensajeriaUrl}/api/message/CrearMensaje`, mensajePayload)
      .subscribe({
        next: (res) => {
          console.log('📩 Mensaje enviado automáticamente desde URL:', res);
        },
        error: (err) => {
          console.error('❌ Error enviando mensaje automático desde URL:', err);
        },
      });
  }

  flipCard(index: number) {
    this.tarotistas[index].flipped = true;
  }

  // 🔥 ABRIR FORMULARIO
  abrirFormulario(tarotista: Tarotista) {
    console.log('🔄 Abriendo formulario para:', tarotista.nombre);
    this.selectedTarotista = tarotista;
    this.showDataModal = true;
  }

  cerrarFormulario() {
    this.selectedTarotista = null;
    this.showDataModal = false;
  }

  private sendUserDataToBackend(userData: any): void {
    console.log('📤 Enviando datos al backend...');

    this.http.post(`${this.backendUrl}/api/recolecta`, userData).subscribe({
      next: (response) => {
        console.log('✅ Datos enviados correctamente al backend:', response);
      },
      error: (error) => {
        console.error('❌ Error enviando datos al backend:', error);
      },
    });
  }

  // 🚀 INICIAR PAGO (AQUÍ ES DONDE SE CARGA STRIPE)
  async iniciarPago() {
    if (!this.selectedTarotista) return;

    // Validar datos del cliente
    const { nombre, apellido, email, telefono } = this.userData;
    if (!nombre || !apellido || !email || !telefono) {
      this.paymentError = 'Por favor complete todos los campos obligatorios.';
      return;
    }

    console.log('📝 Datos del formulario válidos:', this.userData);

    // Guardar en sessionStorage
    try {
      sessionStorage.setItem('userData', JSON.stringify(this.userData));
      console.log('✅ Datos guardados en sessionStorage');
    } catch (error) {
      console.error('❌ Error guardando en sessionStorage:', error);
    }

    // Enviar al backend
    this.sendUserDataToBackend(this.userData);

    // Cerrar modal de datos
    this.showDataModal = false;

    // 🔥 AQUÍ ES DONDE CARGAMOS STRIPE POR PRIMERA VEZ
    console.log('💳 Iniciando proceso de pago - cargando Stripe...');

    const stripeLoaded = await this.loadStripeIfNeeded();
    if (!stripeLoaded) {
      // Error ya mostrado en loadStripeIfNeeded
      this.showDataModal = true; // Volver al formulario
      return;
    }

    // Continuar con el pago
    setTimeout(async () => {
      await this.promptForPayment();
    }, 100);
  }

  // 🔥 PREPARAR EL PAGO
  async promptForPayment(): Promise<void> {
    console.log('💳 EJECUTANDO promptForPayment() - Stripe ya cargado');

    // Verificar que Stripe esté disponible
    if (!this.stripe) {
      console.error('❌ Stripe no está disponible');
      this.paymentError =
        'Sistema de pagos no disponible. Intenta recargar la página.';
      return;
    }

    this.showPaymentModal = true;
    this.paymentError = null;
    this.isProcessingPayment = true;

    // Limpiar elemento anterior
    if (this.paymentElement) {
      try {
        this.paymentElement.destroy();
      } catch (error) {
        console.log('Error destruyendo elemento anterior:', error);
      }
      this.paymentElement = undefined;
    }

    try {
      // Preparar items para el pago
      const items = [
        {
          id: `consulta_${this.selectedTarotista!.id}`,
          amount: this.selectedTarotista!.precio * 100,
        },
      ];

      // Validar userData nuevamente
      if (!this.userData) {
        const savedUserData = sessionStorage.getItem('userData');
        if (savedUserData) {
          try {
            this.userData = JSON.parse(savedUserData);
          } catch (error) {
            console.error('❌ Error al parsear datos guardados:', error);
            this.userData = null;
          }
        }
      }

      if (!this.userData) {
        this.paymentError =
          'Datos del cliente no encontrados. Complete el formulario primero.';
        this.isProcessingPayment = false;
        this.showPaymentModal = false;
        this.showDataModal = true;
        return;
      }

      // Validar campos específicos
      const nombre = this.userData.nombre?.toString().trim();
      const apellido = this.userData.apellido?.toString().trim();
      const email = this.userData.email?.toString().trim();
      const telefono = this.userData.telefono?.toString().trim();

      if (!nombre || !apellido || !email || !telefono) {
        const faltantes = [];
        if (!nombre) faltantes.push('nombre');
        if (!apellido) faltantes.push('apellido');
        if (!email) faltantes.push('email');
        if (!telefono) faltantes.push('teléfono');

        this.paymentError = `Faltan datos: ${faltantes.join(
          ', '
        )}. Complete el formulario primero.`;
        this.isProcessingPayment = false;
        this.showPaymentModal = false;
        this.showDataModal = true;
        return;
      }

      // Crear customerInfo
      const customerInfo = {
        name: `${nombre} ${apellido}`,
        email: email,
        phone: telefono,
      };

      const requestBody = {
        items,
        customerInfo,
        metadata: {
          // ⭐ NUEVO: Agregar metadata
          tarotistaId: this.selectedTarotista!.id.toString(),
        },
      };
      const fullUrl = `${this.backendUrl}/api/pagos/create-payment-intent`;

      console.log('📤 Solicitando PaymentIntent al backend:', fullUrl);

      const response = await this.http
        .post<{ clientSecret: string }>(fullUrl, requestBody)
        .toPromise();

      if (!response || !response.clientSecret) {
        throw new Error(
          'Error obteniendo información de pago del servidor. Intenta de nuevo.'
        );
      }

      this.clientSecret = response.clientSecret;
      console.log('✅ ClientSecret obtenido del backend');

      // Crear elementos de Stripe
      this.elements = this.stripe.elements({
        clientSecret: this.clientSecret,
        appearance: { theme: 'stripe' },
      });

      this.paymentElement = this.elements.create('payment');
      this.isProcessingPayment = false;

      // Montar elemento en DOM
      setTimeout(() => {
        const paymentElementContainer = document.getElementById(
          'payment-element-container-tarotista'
        );

        if (paymentElementContainer && this.paymentElement) {
          this.paymentElement.mount(paymentElementContainer);
          console.log('✅ Elemento de pago montado en DOM');
        } else {
          console.error('❌ No se encontró el contenedor del elemento de pago');
          this.paymentError =
            'No se puede mostrar el formulario de pago. Intenta de nuevo.';
        }
      }, 100);
    } catch (error: any) {
      console.error('❌ Error en promptForPayment:', error);

      let userError = 'Error inicializando el pago. Intenta de nuevo.';
      if (error.status === 400) {
        userError = `Error del servidor (400): ${
          error.error?.error || error.error || 'Solicitud incorrecta'
        }`;
      } else if (error.status === 500) {
        userError = 'Error interno del servidor. Intenta más tarde.';
      }

      this.paymentError = userError;
      this.isProcessingPayment = false;
    }
  }

  async handlePaymentSubmit(): Promise<void> {
    if (
      !this.stripe ||
      !this.elements ||
      !this.clientSecret ||
      !this.paymentElement
    ) {
      this.paymentError = 'Sistema de pagos no inicializado correctamente.';
      this.isProcessingPayment = false;
      return;
    }

    // 🔥 INICIAR LOADING
    this.isProcessingPayment = true;
    this.paymentError = null;
    this.showLoadingModal = true; // ← MOSTRAR MODAL DE LOADING
    this.loadingStep = 1; // ← Paso 1: Conectando

    console.log('💳 Confirmando pago...');

    // 🔥 Simular progresión de pasos
    setTimeout(() => {
      if (this.showLoadingModal) {
        // Solo si aún está en loading
        this.loadingStep = 2; // Paso 2: Procesando pago
      }
    }, 1500);

    const { error, paymentIntent } = await this.stripe.confirmPayment({
      elements: this.elements,
      confirmParams: {
        return_url: window.location.origin + window.location.pathname,
      },
      redirect: 'if_required',
    });

    if (error) {
      console.error('❌ Error en el pago:', error);

      // 🔥 OCULTAR LOADING Y MOSTRAR ERROR
      this.showLoadingModal = false;
      this.loadingStep = 0;

      this.paymentError = error.message || 'Error inesperado durante el pago.';
      this.isProcessingPayment = false;
    } else if (paymentIntent) {
      console.log('📊 Estado del pago:', paymentIntent.status);

      switch (paymentIntent.status) {
        case 'succeeded':
          console.log('✅ ¡Pago exitoso para consulta de tarotista!');

          // 🔥 Paso 3: Notificando al tarotista
          this.loadingStep = 3;

          // INCREMENTAR CONSULTAS DEL TAROTISTA
          if (this.selectedTarotista?.id) {
            this.http
              .patch(
                `${this.backendUrl}/api/tarotistas/incrementar-consultas/${this.selectedTarotista.id}`,
                {}
              )
              .subscribe({
                next: (response: any) => {
                  console.log(
                    '✅ Consultas incrementadas exitosamente:',
                    response
                  );
                },
                error: (error) => {
                  console.error('❌ Error incrementando consultas:', error);
                },
              });
          }

          // CERRAR MODAL DE PAGO
          this.showPaymentModal = false;

          // Limpiar elemento de pago
          if (this.paymentElement) {
            try {
              this.paymentElement.destroy();
            } catch (destroyError) {
              console.log('Error al destruir elemento de pago:', destroyError);
            }
            this.paymentElement = undefined;
          }

          // ENVIAR MENSAJE AL BACKEND DE MENSAJERÍA
          const mensajePayload = {
            sessionId: '1234',
            phoneNumberCliente: this.userData.telefono,
            phoneNumberMaestro:
              this.selectedTarotista?.phoneNumberMaestro || 'N/A',
            nombreDelCliente: `${this.userData.nombre} ${this.userData.apellido}`,
            message: `El cliente ${this.userData.nombre} ${
              this.userData.apellido
            } ( ${this.userData.telefono} ) reservó una consulta con ${this.selectedTarotista?.nombre}${
              this.userData.fecha
                ? ` para la fecha: ${this.userData.fecha}`
                : ' para hoy'
            }.`,
          };

          this.http
            .post(
              `${this.mensajeriaUrl}/api/messages/CrearMensaje`,
              mensajePayload
            )
            .subscribe({
              next: (res) => {
                console.log(
                  '📩 Mensaje guardado en backend de mensajería:',
                  res
                );

                // 🔥 OCULTAR LOADING Y MOSTRAR ÉXITO CON DELAY
                setTimeout(() => {
                  this.showLoadingModal = false;
                  this.loadingStep = 0;
                  this.showSuccessModal = true;
                }, 2000); // 2 segundos para que se vea la finalización
              },
              error: (err) => {
                console.error(
                  '❌ Error al enviar mensaje al backend de mensajería:',
                  err
                );

                // 🔥 MOSTRAR ÉXITO AUNQUE HAYA ERROR EN MENSAJERÍA
                setTimeout(() => {
                  this.showLoadingModal = false;
                  this.loadingStep = 0;
                  this.showSuccessModal = true;
                }, 2000);
              },
            });

          this.isProcessingPayment = false;
          break;

        case 'processing':
          console.log('⏳ Pago en proceso...');

          // 🔥 MANTENER LOADING PERO CAMBIAR MENSAJE
          this.loadingStep = 2;
          setTimeout(() => {
            this.showLoadingModal = false;
            this.loadingStep = 0;
            this.paymentError =
              'El pago se está procesando. Te notificaremos cuando esté completo.';
            this.isProcessingPayment = false;
          }, 3000);
          break;

        case 'requires_payment_method':
          console.log('❌ Pago falló - se requiere otro método de pago');

          // 🔥 OCULTAR LOADING Y MOSTRAR ERROR
          this.showLoadingModal = false;
          this.loadingStep = 0;

          this.paymentError =
            'El pago falló. Por favor intenta con otro método de pago.';
          this.isProcessingPayment = false;
          break;

        case 'requires_action':
          console.log('⚠️ Se requiere acción adicional del usuario');

          // 🔥 OCULTAR LOADING Y MOSTRAR ERROR
          this.showLoadingModal = false;
          this.loadingStep = 0;

          this.paymentError =
            'Se requiere una acción adicional para completar el pago.';
          this.isProcessingPayment = false;
          break;

        default:
          console.log(`⚠️ Estado de pago desconocido: ${paymentIntent.status}`);

          // 🔥 OCULTAR LOADING Y MOSTRAR ERROR
          this.showLoadingModal = false;
          this.loadingStep = 0;

          this.paymentError = `Estado del pago: ${paymentIntent.status}. Por favor intenta de nuevo.`;
          this.isProcessingPayment = false;
          break;
      }
    } else {
      console.error('❌ No se pudo determinar el estado del pago');

      // 🔥 OCULTAR LOADING Y MOSTRAR ERROR
      this.showLoadingModal = false;
      this.loadingStep = 0;

      this.paymentError = 'No se pudo determinar el estado del pago.';
      this.isProcessingPayment = false;
    }
  }

  // 🔥 CANCELAR PAGO
  cancelPayment(): void {
    console.log('❌ Pago cancelado por el usuario');

    this.showPaymentModal = false;
    this.clientSecret = null;

    // Limpiar elemento de pago
    if (this.paymentElement) {
      try {
        this.paymentElement.destroy();
      } catch (error) {
        console.log('Error al destruir elemento de pago:', error);
      }
      this.paymentElement = undefined;
    }

    // Limpiar elementos de Stripe
    if (this.elements) {
      this.elements = undefined;
    }

    this.isProcessingPayment = false;
    this.paymentError = null;
  }

  // 🎨 ANIMACIONES CON GSAP
  ngAfterViewInit() {
    // Verificar que GSAP esté disponible
    if (typeof gsap !== 'undefined') {
      gsap.from('.card', {
        y: 100,
        opacity: 0,
        stagger: 0.1,
        duration: 1.2,
        ease: 'back.out(1.5)',
        scrollTrigger: {
          trigger: '.tarotistas-container',
          start: 'top 80%',
        },
      });
    } else {
      console.warn(
        '⚠️ GSAP no está disponible - las animaciones no funcionarán'
      );
    }
  }

  // 🔄 NAVEGACIÓN A PDF
  navegarAPdf(tipoPdf: string) {
    console.log('🔄 Navegando a PDF:', tipoPdf);
    this.router.navigate(['pdf', tipoPdf]);
  }
  getPreviousTarotista(currentIndex: number): Tarotista {
    const previousIndex = currentIndex - 1;
    return this.tarotistas[previousIndex] || this.tarotistas[0];
  }
  getStarsArray(calificacion: number): number[] {
    const stars = Math.round(calificacion);
    return Array(Math.min(5, Math.max(0, stars))).fill(0);
  }
  formatCalificacion(calificacion: number): string {
    return calificacion.toFixed(1);
  }
  getOpinionMessage(calificacion: number): string {
    if (calificacion >= 4.9) {
      return '¡Perfección absoluta! Una experiencia mística inolvidable 🌟✨';
    } else if (calificacion >= 4.8) {
      return '¡Excepcional! Conectó inmediatamente con mi energía 🔮💫';
    } else if (calificacion >= 4.7) {
      return '¡Increíble! Sus predicciones fueron exactas y transformadoras 🌙⭐';
    } else if (calificacion >= 4.6) {
      return '¡Extraordinario! Me ayudó a encontrar mi camino espiritual 🌟🔥';
    } else if (calificacion >= 4.5) {
      return '¡Excepcional! Una experiencia transformadora y muy precisa 🌟';
    } else if (calificacion >= 4.4) {
      return 'Excelente conexión espiritual, muy recomendado 🌙✨';
    } else if (calificacion >= 4.3) {
      return 'Fantástica lectura, me dio mucha claridad y paz 💫🔮';
    } else if (calificacion >= 4.2) {
      return 'Excelente consulta, muy clara y precisa 🌙';
    } else if (calificacion >= 4.1) {
      return 'Muy profesional y acertada, superó mis expectativas ⭐💫';
    } else if (calificacion >= 4.0) {
      return 'Excelente tarotista, me ayudó mucho con mis dudas ✨🔮';
    } else if (calificacion >= 3.95) {
      return 'Muy buena lectura, conectó bien con mi situación 🌙💫';
    } else if (calificacion >= 3.9) {
      return 'Buena consulta, obtuve respuestas claras y útiles 🔮⭐';
    } else if (calificacion >= 3.85) {
      return 'Consulta satisfactoria, me orientó bien en mis decisiones ✨';
    } else if (calificacion >= 3.8) {
      return 'Buena experiencia, me ayudó a reflexionar sobre mi futuro 🌙';
    } else {
      // Caso de respaldo para calificaciones menores a 3.8 (aunque no deberían existir)
      return 'Consulta positiva con buenos consejos espirituales 💫';
    }
  }
  obtenerUrlImagen(tarotista: any): string {
    if (tarotista?.foto_perfil) {
      return `http://localhost:3010${tarotista.foto_perfil}`;
    }
    return '/logo.png';
  }
  /**
   * 🔥 MANEJAR ERROR DE IMAGEN
   */
  onImageError(event: any): void {
    // Si la imagen falla al cargar, usar imagen por defecto
    event.target.src = '/logo.png';
  }

  cerrarModalExito(): void {
    this.showSuccessModal = false;
    this.selectedTarotista = null;

    // Opcional: hacer scroll hacia arriba para mejor UX
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 🔥 EXPLORAR MÁS SERVICIOS
  explorarServicios(): void {
    this.cerrarModalExito();

    // Hacer scroll a la sección de servicios
    const servicesSection = document.querySelector('.services-section');
    if (servicesSection) {
      servicesSection.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // 🔥 VER OTROS TAROTISTAS
  verOtrosTarotistas(): void {
    this.cerrarModalExito();

    // Hacer scroll a la sección de tarotistas
    const tarotistasSection = document.querySelector('.tarotistas-wrapper');
    if (tarotistasSection) {
      tarotistasSection.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
