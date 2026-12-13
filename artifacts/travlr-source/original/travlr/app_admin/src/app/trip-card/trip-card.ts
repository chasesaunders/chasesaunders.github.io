import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Router } from '@angular/router';
import { Trip } from '../models/trip';
import { TripDataService } from '../trip-data';

@Component({
  selector: 'app-trip-card',
  standalone: true,
  imports: [],
  templateUrl: './trip-card.html',
  styleUrl: './trip-card.css',
})
export class TripCard {
  @Input('trip') trip!: Trip;
  @Output() deleted = new EventEmitter<string>();

  constructor(
    private router: Router,
    private tripData: TripDataService,
  ) {}

  public editTrip(trip: Trip): void {
    localStorage.setItem('tripCode', trip.code);
    this.router.navigate(['/edit-trip']);
  }

  public deleteTrip(trip: Trip): void {
    if (!window.confirm(`Delete ${trip.name}?`)) return;
    this.tripData.deleteTrip(trip.code).subscribe({
      next: () => this.deleted.emit(trip.code),
    });
  }
}
