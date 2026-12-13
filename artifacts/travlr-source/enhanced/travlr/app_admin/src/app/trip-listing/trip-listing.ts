import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TripCard } from '../trip-card/trip-card';
import { Trip } from '../models/trip';
import { TripDataService, TripPage } from '../trip-data';
import { apiErrorMessage } from '../api-error';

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
  errorMessage = '';
  isLoading = true;
  nextCursor: string | null = null;
  previousCursor: string | null = null;
  cursorHistory: Array<string | null> = [];
  private cursor: string | null = null;

  constructor(
    private tripDataService: TripDataService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadTrips();
  }

  public addTrip(): void {
    this.router.navigate(['/add-trip']);
  }

  public removeTrip(tripCode: string): void {
    this.trips = this.trips.filter((trip) => trip.code !== tripCode);
    this.message = this.trips.length
      ? `Trip ${tripCode} deleted.`
      : `Trip ${tripCode} deleted. This page is now empty.`;
  }

  public loadNextPage(): void {
    if (!this.nextCursor) return;
    this.cursorHistory.push(this.cursor);
    this.cursor = this.nextCursor;
    this.loadTrips();
  }

  public loadPreviousPage(): void {
    if (!this.cursorHistory.length) return;
    this.cursor = this.cursorHistory.pop() ?? null;
    this.loadTrips();
  }

  private loadTrips(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.tripDataService.getTrips(this.cursor).subscribe({
      next: (page: TripPage) => {
        this.trips = page.items;
        this.nextCursor = page.nextCursor;
        this.previousCursor = page.previousCursor;
        this.message =
          page.items.length > 0
            ? `Showing ${page.items.length} trips on page ${this.cursorHistory.length + 1}.`
            : 'There were no trips retrieved from the database.';
        this.isLoading = false;
      },
      error: (error: unknown) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to load trips. Please try again.');
        this.isLoading = false;
      },
    });
  }
}
