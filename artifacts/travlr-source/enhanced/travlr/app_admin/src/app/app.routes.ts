import { Routes } from '@angular/router';
import { TripListing } from './trip-listing/trip-listing';
import { AddTrip } from './add-trip/add-trip';
import { EditTrip } from './edit-trip/edit-trip';
import { AdminLogin } from './admin-login/admin-login';
import { CustomerManagement } from './customer-management/customer-management';
import { adminGuard } from './auth.guard';

export const routes: Routes = [
  { path: 'login', component: AdminLogin },
  { path: '', component: TripListing, canActivate: [adminGuard] },
  { path: 'add-trip', component: AddTrip, canActivate: [adminGuard] },
  { path: 'edit-trip', component: EditTrip, canActivate: [adminGuard] },
  { path: 'customers', component: CustomerManagement, canActivate: [adminGuard] },
  { path: '**', redirectTo: '' },
];
