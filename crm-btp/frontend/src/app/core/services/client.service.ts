import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Client, ClientType } from '../models/crm.model';

/** Payload accepted by POST /api/v1/clients (backend CreateClientRequest). */
export interface ClientPayload {
  type: ClientType;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  wilaya?: string;
  commune?: string;
  notes?: string;
  source?: string;
  nif?: string;
  nis?: string;
  rc?: string;
}

/** PUT /api/v1/clients/:id also requires the status. */
export interface ClientUpdatePayload extends ClientPayload {
  status: 'ACTIVE' | 'INACTIVE';
}

interface DataResponse<T> {
  data: T;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class ClientService {
  private http = inject(HttpClient);
  private readonly API_URL = '/api/v1/clients';

  /** Backend caps limit at 100 and returns null (not []) when there is no client. */
  list(limit = 100, offset = 0): Observable<Client[]> {
    const params = new HttpParams().set('limit', limit).set('offset', offset);
    return this.http
      .get<DataResponse<Client[] | null>>(this.API_URL, { params })
      .pipe(map((res) => res.data ?? []));
  }

  get(id: string): Observable<Client> {
    return this.http.get<DataResponse<Client>>(`${this.API_URL}/${id}`).pipe(map((res) => res.data));
  }

  create(payload: ClientPayload): Observable<Client> {
    return this.http.post<DataResponse<Client>>(this.API_URL, payload).pipe(map((res) => res.data));
  }

  update(id: string, payload: ClientUpdatePayload): Observable<Client> {
    return this.http.put<DataResponse<Client>>(`${this.API_URL}/${id}`, payload).pipe(map((res) => res.data));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<unknown>(`${this.API_URL}/${id}`).pipe(map(() => undefined));
  }

  /** Clients handlers answer errors as { "error": "..." }. */
  static errorMessage(err: HttpErrorResponse, fallback: string): string {
    if (err.status === 0 || err.status >= 500) return 'Serveur injoignable ou erreur serveur. Réessayez.';
    return err.error?.error || err.error?.message || fallback;
  }
}
