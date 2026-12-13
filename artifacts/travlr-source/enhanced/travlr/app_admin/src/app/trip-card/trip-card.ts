import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Router } from '@angular/router';
import { Trip } from '../models/trip';
import { TripDataService } from '../trip-data';
import { apiErrorMessage } from '../api-error';

@Component({
  selector: 'app-trip-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './trip-card.html',
  styleUrl: './trip-card.css',
})
export class TripCard {
  @Input('trip') trip!: Trip;
  @Output() deleted = new EventEmitter<string>();
  errorMessage = '';
  isDeleting = false;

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
    this.errorMessage = '';
    this.isDeleting = true;
    this.tripData.deleteTrip(trip.code).subscribe({
      next: () => {
        this.isDeleting = false;
        this.deleted.emit(trip.code);
      },
      error: (error: unknown) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to delete this trip. Please try again.');
        this.isDeleting = false;
      },
    });
  }
}
