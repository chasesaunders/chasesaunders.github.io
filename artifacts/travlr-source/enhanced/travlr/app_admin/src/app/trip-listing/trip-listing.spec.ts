import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { TripDataService, TripPage } from '../trip-data';
import { TripListing } from './trip-listing';

describe('TripListing', () => {
  let fixture: ComponentFixture<TripListing>;
  let tripsResponse: Subject<TripPage>;

  beforeEach(async () => {
    tripsResponse = new Subject<TripPage>();
    await TestBed.configureTestingModule({
      imports: [TripListing],
      providers: [
        provideRouter([]),
        {
          provide: TripDataService,
          useValue: {
            getTrips: () => tripsResponse.asObservable(),
            getTrip: () => of({}),
            addTrip: () => of({}),
            updateTrip: () => of({}),
            deleteTrip: () => of(undefined),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(TripListing);
    fixture.detectChanges();
  });

  it('shows loading and then the successful trip result', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Loading trips...');

    tripsResponse.next({
      items: [
        {
          code: 'TEST-1',
          name: 'Test Trip',
          length: '7 days',
          start: '2030-04-15',
          resort: 'Reef Bay',
          perPerson: 750,
          image: 'reef.jpg',
          description: 'A test trip.',
        },
      ],
      limit: 10,
      nextCursor: null,
      previousCursor: null,
    });
    fixture.changeDetectorRef.detectChanges();

    expect(element.textContent).toContain('Showing 1 trips on page 1.');
    expect(element.textContent).toContain('Test Trip');
  });

  it('shows a safe API error to the administrator', () => {
    tripsResponse.error(
      new HttpErrorResponse({
        status: 503,
        error: { message: 'Trip service is temporarily unavailable.' },
      }),
    );
    fixture.changeDetectorRef.detectChanges();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain('Trip service is temporarily unavailable.');
  });
});
