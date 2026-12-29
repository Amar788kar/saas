import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { BehaviorSubject, catchError, filter, finalize, switchMap, take, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

// Shared across requests: only one refresh call runs at a time,
// concurrent 401s wait for its result then replay with the new token.
let refreshing = false;
const refreshedToken$ = new BehaviorSubject<string | null>(null);

const PUBLIC_AUTH_URLS = ['/auth/login', '/auth/register', '/auth/refresh'];

function withToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const authService = inject(AuthService);
  const isPublic = PUBLIC_AUTH_URLS.some((u) => req.url.includes(u));
  const token = authService.getAccessToken();

  const authReq = token && !isPublic ? withToken(req, token) : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || isPublic || !authService.getRefreshToken()) {
        if (error.status === 401 && !isPublic) {
          authService.logout();
        }
        return throwError(() => error);
      }

      if (refreshing) {
        return refreshedToken$.pipe(
          filter((t): t is string => t !== null),
          take(1),
          switchMap((t) => (t ? next(withToken(req, t)) : throwError(() => error)))
        );
      }

      refreshing = true;
      refreshedToken$.next(null);

      // AuthService.refreshToken() logs out by itself on failure
      return authService.refreshToken().pipe(
        switchMap((res) => {
          refreshedToken$.next(res.access_token);
          return next(withToken(req, res.access_token));
        }),
        catchError((refreshErr) => {
          refreshedToken$.next(''); // '' = refresh failed, release waiting requests
          return throwError(() => refreshErr);
        }),
        finalize(() => {
          refreshing = false;
        })
      );
    })
  );
};
