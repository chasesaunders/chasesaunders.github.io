import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Trip } from '../models/trip';
import { TripDataService } from '../trip-data';
import { apiErrorMessage } from '../api-error';

@Component({
  selector: 'app-edit-trip',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit-trip.html',
  styleUrl: './edit-trip.css',
})
export class EditTrip implements OnInit {
  public editForm!: FormGroup;
  trip!: Trip;
  submitted = false;
  message = '';
  errorMessage = '';
  isLoading = true;
  isSaving = false;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private tripDataService: TripDataService,
  ) {}

  ngOnInit(): void {
    const tripCode = localStorage.getItem('tripCode');
    if (!tripCode) {
      this.errorMessage = 'Select a trip to edit.';
      this.isLoading = false;
      this.router.navigate(['/']);
      return;
    }

    this.editForm = this.formBuilder.group({
      _id: [],
      code: [tripCode, Validators.required],
      name: ['', Validators.required],
      length: ['', Validators.required],
      start: ['', Validators.required],
      resort: ['', Validators.required],
      perPerson: [null, [Validators.required, Validators.min(0)]],
      image: ['', Validators.required],
      description: ['', Validators.required],
    });

    this.tripDataService.getTrip(tripCode).subscribe({
      next: (value: Trip | Trip[]) => {
        const selectedTrip = Array.isArray(value) ? value[0] : value;
        this.trip = selectedTrip;

        if (selectedTrip) {
          this.editForm.patchValue(selectedTrip);
          this.message = `Trip: ${tripCode} retrieved`;
        } else {
          this.errorMessage = 'Trip not found. Return to the listing and select another trip.';
        }

        this.isLoading = false;
      },
      error: (error: unknown) => {
        this.errorMessage = apiErrorMessage(error, 'Unable to load this trip. Please try again.');
        this.isLoading = false;
      },
    });
  }

  public onSubmit(): void {
    this.submitted = true;
    if (this.editForm.valid) {
      this.errorMessage = '';
      this.isSaving = true;
      this.tripDataService.updateTrip(this.editForm.value as Trip).subscribe({
        next: () => {
          this.router.navigate(['/']);
        },
        error: (error: unknown) => {
          this.errorMessage = apiErrorMessage(error, 'Unable to save this trip. Please try again.');
          this.isSaving = false;
        },
      });
    }
  }

  get f() {
    return this.editForm.controls;
  }
}
