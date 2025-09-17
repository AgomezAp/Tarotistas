import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private apiUrl = 'http://localhost:3010/api/payments'; // Ajusta a tu backend

  constructor(private http: HttpClient) {}

  createCheckoutSession(tarotista: any, cliente: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/session`, {
      items: [
        {
          name: `Consulta con ${tarotista.nombre}`,
          amount: tarotista.precio * 100, // Stripe trabaja en centavos
          quantity: 1,
          tarotistaId: tarotista.id,
          phoneNumberMaestro: tarotista.phoneNumberMaestro || null,
        },
      ],
      customerInfo: cliente,
    });
  }
}
