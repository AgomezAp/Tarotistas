import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, tap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.getToken();

  // 🔥 DEFINIR RUTAS QUE NO NECESITAN TOKEN
  const publicRoutes = [
    '/obtener', // GET tarotistas
    '/calificar', // POST calificar
    '/foto', // GET imágenes
  ];

  const isPublicRoute = publicRoutes.some(
    (route) =>
      req.url.includes(route) &&
      (req.method === 'GET' ||
        (route === '/calificar' && req.method === 'POST'))
  );

  // 🔥 ESPECÍFICAMENTE PARA IMÁGENES
  const isImageRequest = req.url.includes('/foto') && req.method === 'GET';

  console.log('🔍 Interceptor para:', req.url);
  console.log('🖼️ Es petición de imagen:', isImageRequest);
  console.log('🌐 Es ruta pública:', isPublicRoute);
  console.log('🔑 Token disponible:', !!token);

  let authReq = req;

  // 🔥 NO AGREGAR TOKEN A RUTAS PÚBLICAS NI IMÁGENES
  if (token && !isPublicRoute && !isImageRequest) {
    authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${token}`),
    });
    console.log('✅ Token agregado a la petición');
  } else if (isImageRequest) {
    console.log('🖼️ Petición de imagen - sin token');
  } else if (isPublicRoute) {
    console.log('🌐 Ruta pública - sin token');
  } else {
    console.log('❌ No hay token disponible');
  }

  return next(authReq).pipe(
    tap(() => console.log('✅ Petición exitosa a:', req.url)),
    catchError((error: HttpErrorResponse) => {
      console.log(
        '❌ Error en petición:',
        error.status,
        req.url,
        error.message
      );

      // 🔥 NO REDIRIGIR AL LOGIN SI ES IMAGEN O RUTA PÚBLICA
      if (
        (error.status === 401 || error.status === 403) &&
        !isPublicRoute &&
        !isImageRequest
      ) {
        console.log('🔐 Token inválido, cerrando sesión...');
        authService.logout();
        router.navigate(['/login']);
      } else if (isImageRequest && error.status === 404) {
        console.log('🖼️ Imagen no encontrada - error normal');
      }

      return throwError(() => error);
    })
  );
};
