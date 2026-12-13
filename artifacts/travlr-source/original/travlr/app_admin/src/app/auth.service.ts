import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:3000/api';
  private readonly tokenKey = 'travlrAdminToken';
  private readonly userKey = 'travlrAdminUser';

  constructor(private http: HttpClient) {}

  get token(): string | null {
    const token = sessionStorage.getItem(this.tokenKey);
    if (!token) return null;
    try {
      const encodedPayload = token.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/');
      if (!encodedPayload) throw new Error('Malformed token.');
      const payload = JSON.parse(atob(encodedPayload.padEnd(Math.ceil(encodedPayload.length / 4) * 4, '='))) as { exp?: number };
      if (!payload.exp || payload.exp <= Date.now() / 1000) throw new Error('Expired token.');
      return token;
    } catch {
      this.logout();
      return null;
    }
  }

  get currentUser(): AuthUser | null {
    const storedUser = sessionStorage.getItem(this.userKey);
    if (!storedUser) return null;
    try {
      return JSON.parse(storedUser) as AuthUser;
    } catch {
      this.logout();
      return null;
    }
  }

  get isAdmin(): boolean {
    return Boolean(this.token && this.currentUser?.role === 'admin');
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap((response) => {
        sessionStorage.setItem(this.tokenKey, response.token);
        sessionStorage.setItem(this.userKey, JSON.stringify(response.user));
      }),
    );
  }

  logout(): void {
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.userKey);
  }
}