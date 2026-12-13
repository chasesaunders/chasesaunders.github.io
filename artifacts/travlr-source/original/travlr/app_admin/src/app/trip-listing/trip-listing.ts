import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TripCard } from '../trip-card/trip-card';
import { Trip } from '../models/trip';
import { TripDataService } from '../trip-data';

@Component({
  selector: 'app-trip-listing',
  standalone: true,
  imports: [CommonModule, TripCard],
  templateUrl: './trip-listing.html',
  styleUrl: './trip-listing.css',
})
export class TripListing implements OnInit {
  trips: Trip[] = [];
  message = '';

  constructor(
    private tripDataService: TripDataService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.getStuff();
  }

  public addTrip(): void {
    this.router.navigate(['/add-trip']);
  }

  public removeTrip(tripCode: string): void {
    this.trips = this.trips.filter((trip) => trip.code !== tripCode);
    this.message = 'Trip deleted.';
  }

  private getStuff(): void {
    this.tripDataService.getTrips().subscribe({
      next: (value: Trip[]) => {
        this.trips = value;
        this.message =
          value.length > 0
            ? `There are ${value.length} trips available.`
            : 'There were no trips retrieved from the database.';
        console.log(this.message);
      },
      error: (error: unknown) => {
        console.log('Error: ' + error);
      },
    });
  }
}
