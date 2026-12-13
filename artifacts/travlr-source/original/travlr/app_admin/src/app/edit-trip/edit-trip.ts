import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Trip } from '../models/trip';
import { TripDataService } from '../trip-data';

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

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private tripDataService: TripDataService,
  ) {}

  ngOnInit(): void {
    const tripCode = localStorage.getItem('tripCode');
    if (!tripCode) {
      alert("Something wrong, couldn't find where I stashed tripCode!");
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
      perPerson: ['', Validators.required],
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
          this.message = 'No Trip Retrieved!';
        }

        console.log(this.message);
      },
      error: (error: unknown) => {
        console.log('Error: ' + error);
      },
    });
  }

  public onSubmit(): void {
    this.submitted = true;
    if (this.editForm.valid) {
      this.tripDataService.updateTrip(this.editForm.value as Trip).subscribe({
        next: () => {
          this.router.navigate(['/']);
        },
        error: (error: unknown) => {
          console.log('Error: ' + error);
        },
      });
    }
  }

  get f() {
    return this.editForm.controls;
  }
}
