import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Trip } from '../models/trip';
import { TripDataService } from '../trip-data';
import { apiErrorMessage } from '../api-error';

@Component({
  selector: 'app-add-trip',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-trip.html',
  styleUrl: './add-trip.css',
})
export class AddTrip implements OnInit {
  addForm!: FormGroup;
  submitted = false;
  errorMessage = '';
  isSaving = false;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private tripService: TripDataService,
  ) {}

  ngOnInit(): void {
    this.addForm = this.formBuilder.group({
      _id: [],
      code: ['', Validators.required],
      name: ['', Validators.required],
      length: ['', Validators.required],
      start: ['', Validators.required],
      resort: ['', Validators.required],
      perPerson: [null, [Validators.required, Validators.min(0)]],
      image: ['', Validators.required],
      description: ['', Validators.required],
    });
  }

  public onSubmit(): void {
    this.submitted = true;
    if (this.addForm.valid) {
      this.errorMessage = '';
      this.isSaving = true;
      this.tripService.addTrip(this.addForm.value as Trip).subscribe({
        next: () => {
          this.router.navigate(['/']);
        },
        error: (error: unknown) => {
          this.errorMessage = apiErrorMessage(error, 'Unable to add this trip. Please try again.');
          this.isSaving = false;
        },
      });
    }
  }

  get f() {
    return this.addForm.controls;
  }
}
