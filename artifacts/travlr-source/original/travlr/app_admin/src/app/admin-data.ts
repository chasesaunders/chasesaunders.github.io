import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CustomerRecord {
  _id: string;
  name: string;
  email: string;
  active: boolean;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class AdminDataService {
  private readonly apiUrl = 'http://localhost:3000/api/admin/customers';

  constructor(private http: HttpClient) {}

  getCustomers(): Observable<CustomerRecord[]> {
    return this.http.get<CustomerRecord[]>(this.apiUrl);
  }

  setCustomerActive(id: string, active: boolean): Observable<CustomerRecord> {
    return this.http.patch<CustomerRecord>(`${this.apiUrl}/${id}`, { active });
  }
}