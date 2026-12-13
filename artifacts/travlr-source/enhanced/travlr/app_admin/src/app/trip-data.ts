import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Trip } from './models/trip';

export interface TripPage {
  items: Trip[];
  limit: number;
  nextCursor: string | null;
  previousCursor: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class TripDataService {
  private readonly apiUrl = 'http://localhost:3000/api/trips';

  constructor(private http: HttpClient) {}

  getTrips(cursor?: string | null, beforeCursor?: string | null): Observable<TripPage> {
    const params: Record<string, string> = { limit: '10' };
    if (cursor) params['cursor'] = cursor;
    if (beforeCursor) params['beforeCursor'] = beforeCursor;
    return this.http.get<TripPage>(this.apiUrl, { params });
  }

  getTrip(tripCode: string): Observable<Trip | Trip[]> {
    return this.http.get<Trip | Trip[]>(`${this.apiUrl}/${tripCode}`);
  }

  addTrip(trip: Trip): Observable<Trip> {
    return this.http.post<Trip>(this.apiUrl, trip);
  }

  updateTrip(trip: Trip): Observable<Trip> {
    return this.http.put<Trip>(`${this.apiUrl}/${trip.code}`, trip);
  }

  deleteTrip(tripCode: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${tripCode}`);
  }
}
