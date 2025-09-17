import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnInit,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PdfViewerModule } from 'ng2-pdf-viewer';
import {
  loadStripe,
  Stripe,
  StripeElements,
  StripePaymentElement,
} from '@stripe/stripe-js';
import { ActivatedRoute, Router } from '@angular/router';
// Configurar el worker de PDF.js

interface PagoEstado {
  pagado: boolean;
  fechaPago?: string;
  usuario?: string;
}
@Component({
  selector: 'app-pdf-reader',
  standalone: true,
  imports: [CommonModule, FormsModule, PdfViewerModule],
  templateUrl: './pdf-reader.component.html',
  styleUrl: './pdf-reader.component.css',
})
export class PdfReaderComponent implements OnInit {
  @ViewChild('pdfCanvas', { static: false })
  pdfCanvas!: ElementRef<HTMLCanvasElement>;
  @Input() pdfUrl: string = '';
  @Input() titulo: string = '';
  @Input() descripcion: string = '';
  @Input() precio: number = 9.99;
  @Input() paginasGratis: number = 5;

  // Variables del PDF
  private pdfDoc: any = null;
  paginaActual: number = 1;
  totalPaginas: number = 0;
  escala: number = 1.5;

  // Variables de pago
  hasAccesoCompleto: boolean = false;
  showPaymentModal: boolean = false;
  isProcessingPayment: boolean = false;
  paymentError: string = '';

  // Datos del usuario para el pago
  userData = {
    email: '',
    nombre: '',
  };

  // Stripe elements - corregidos los tipos
  private stripe: Stripe | null = null;
  private elements: StripeElements | null = null;
  private paymentElement: StripePaymentElement | null = null;
  private stripePublishableKey = 'pk_test_TU_CLAVE_PUBLICA_DE_STRIPE'; // Reemplaza con tu clave

  constructor(private route: ActivatedRoute, private router: Router) {}

  async ngOnInit(): Promise<void> {
    this.route.paramMap.subscribe(async (params) => {
      const tipoPdf = params.get('tipoPdf');
      console.log('📄 Tipo PDF recibido en URL:', tipoPdf);

      if (tipoPdf === 'guia-completa') {
        this.pdfUrl = '/Recortado.pdf'; // 👈 se sirve desde /public
        this.titulo = 'Guía Completa';
        this.descripcion = 'Este es el PDF de la guía completa';
      } else {
        this.router.navigate(['/']);
        return;
      }

      this.verificarAccesoPagado();
    });

    await this.loadStripeClient();
  }

  // Cargar Stripe - método corregido
  async loadStripeClient() {
    try {
      this.stripe = await loadStripe(this.stripePublishableKey);

      if (!this.stripe) {
        console.error('❌ Error cargando Stripe');
        return;
      }

      console.log('✅ Stripe cargado correctamente');
    } catch (error) {
      console.error('❌ Error inicializando Stripe:', error);
    }
  }

  // Cargar PDF

  // Renderizar página actual
  async renderizarPagina() {
    if (!this.pdfDoc || !this.pdfCanvas) return;

    try {
      const pagina = await this.pdfDoc.getPage(this.paginaActual);
      const viewport = pagina.getViewport({ scale: this.escala });

      const canvas = this.pdfCanvas.nativeElement;
      const context = canvas.getContext('2d');

      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await pagina.render({
        canvasContext: context,
        viewport: viewport,
      }).promise;

      // Si no tiene acceso completo y está en páginas de pago, mostrar overlay
      if (!this.hasAccesoCompleto && this.paginaActual > this.paginasGratis) {
        this.mostrarOverlayPago();
      }
    } catch (error) {
      console.error('Error renderizando página:', error);
    }
  }

  // Mostrar overlay de pago sobre el PDF
  mostrarOverlayPago() {
    const canvas = this.pdfCanvas.nativeElement;
    const context = canvas.getContext('2d');

    if (!context) return;

    // Overlay semi-transparente
    context.fillStyle = 'rgba(0, 0, 0, 0.8)';
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Texto de bloqueo
    context.fillStyle = '#d4af37';
    context.font = '24px Arial';
    context.textAlign = 'center';
    context.fillText(
      'Contenido Premium - Paga para continuar',
      canvas.width / 2,
      canvas.height / 2 - 20
    );

    context.font = '16px Arial';
    context.fillText(
      `Solo $${this.precio} para acceso completo`,
      canvas.width / 2,
      canvas.height / 2 + 20
    );
  }

  // Navegación de páginas

  paginaAnterior() {
    if (this.paginaActual > 1) this.paginaActual--;
  }

  paginaSiguiente() {
    const maxPagina = this.hasAccesoCompleto
      ? this.totalPaginas
      : this.paginasGratis;

    if (this.paginaActual < maxPagina) {
      this.paginaActual++;
    } else if (!this.hasAccesoCompleto) {
      this.abrirModalPago();
    }
  }

  // Verificar si ya pagó
  verificarAccesoPagado() {
    const estadoPago = localStorage.getItem(`pdf_acceso_${this.pdfUrl}`);
    if (estadoPago) {
      const pagoData: PagoEstado = JSON.parse(estadoPago);
      this.hasAccesoCompleto = pagoData.pagado;
    }
  }

  // Abrir modal de pago

  abrirModalPago() {
    this.showPaymentModal = true;
    setTimeout(() => this.setupStripePayment(), 100);
  }

  // Configurar Stripe Payment Element
  async setupStripePayment() {
    if (!this.stripe) {
      console.error('Stripe no está inicializado');
      return;
    }

    try {
      // Por ahora simularemos el client_secret, después implementarás el endpoint
      const client_secret = await this.createPaymentIntent();

      this.elements = this.stripe.elements({
        clientSecret: client_secret,
      });

      this.paymentElement = this.elements.create('payment');
      this.paymentElement.mount('#payment-element-pdf');
    } catch (error) {
      console.error('Error configurando pago:', error);
      this.paymentError = 'Error configurando el pago. Intenta de nuevo.';
    }
  }

  // Simular creación de Payment Intent (implementar endpoint real después)
  async createPaymentIntent(): Promise<string> {
    // TEMPORAL: Por ahora retornamos un client_secret simulado
    // Después implementarás el endpoint real en tu backend

    try {
      const response = await fetch('/api/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: this.precio * 100,
          currency: 'usd',
          metadata: {
            producto: 'PDF Premium Access',
            titulo: this.titulo,
          },
        }),
      });

      const { client_secret } = await response.json();
      return client_secret;
    } catch (error) {
      console.error('Error creando payment intent:', error);
      // Por ahora, para testing, simular acceso pagado
      throw new Error('Payment intent no disponible - modo testing');
    }
  }

  // Procesar pago
  async procesarPago() {
    if (!this.stripe || !this.paymentElement) {
      console.error('Stripe o payment element no disponible');
      return;
    }

    this.isProcessingPayment = true;
    this.paymentError = '';

    try {
      const { error } = await this.stripe.confirmPayment({
        elements: this.elements!,
        confirmParams: {
          return_url: window.location.href,
          receipt_email: this.userData.email,
        },
        redirect: 'if_required',
      });

      if (error) {
        this.paymentError = error.message || 'Error procesando el pago';
      } else {
        this.pagoExitoso();
      }
    } catch (error) {
      console.error('Error procesando pago:', error);
      this.paymentError = 'Error procesando el pago. Intenta de nuevo.';
    } finally {
      this.isProcessingPayment = false;
    }
  }

  // Método temporal para testing - simular pago exitoso
  simularPagoExitoso() {
    this.pagoExitoso();
  }

  // Pago exitoso
  pagoExitoso() {
    this.marcarComoPagado();
    this.hasAccesoCompleto = true;
    this.showPaymentModal = false;
    this.renderizarPagina();
    alert('¡Pago exitoso! Ahora tienes acceso completo al contenido.');
  }

  // Marcar como pagado
  marcarComoPagado() {
    const pagoData: PagoEstado = {
      pagado: true,
      fechaPago: new Date().toISOString(),
      usuario: this.userData.email,
    };
    localStorage.setItem(`pdf_acceso_${this.pdfUrl}`, JSON.stringify(pagoData));
  }

  // Cerrar modal
  cerrarModal() {
    this.showPaymentModal = false;
    this.paymentError = '';
  }

  // Cambiar zoom
  cambiarZoom(incremento: number) {
    this.escala += incremento;
    if (this.escala < 0.5) this.escala = 0.5;
    if (this.escala > 3) this.escala = 3;
  }

  irAPagina(event: Event) {
    const target = event.target as HTMLInputElement;
    const pagina = target.valueAsNumber; // 👈 ahora sí válido

    const maxPagina = this.hasAccesoCompleto
      ? this.totalPaginas
      : this.paginasGratis;

    if (pagina >= 1 && pagina <= maxPagina) {
      this.paginaActual = pagina;
    } else if (!this.hasAccesoCompleto && pagina > this.paginasGratis) {
      this.abrirModalPago();
      target.value = this.paginaActual.toString();
    } else {
      target.value = this.paginaActual.toString();
    }
  }
}
