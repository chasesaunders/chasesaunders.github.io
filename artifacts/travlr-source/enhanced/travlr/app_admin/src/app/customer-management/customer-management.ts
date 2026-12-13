import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { AdminDataService, CustomerRecord } from '../admin-data';

@Component({
  selector: 'app-customer-management',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './customer-management.html',
})
export class CustomerManagement implements OnInit {
  customers: CustomerRecord[] = [];
  message = '';

  constructor(private adminData: AdminDataService) {}

  ngOnInit(): void {
    this.loadCustomers();
  }

  toggleStatus(customer: CustomerRecord): void {
    this.adminData.setCustomerActive(customer._id, !customer.active).subscribe({
      next: (updated) => {
        this.customers = this.customers.map((item) => item._id === updated._id ? updated : item);
        this.message = `${updated.name}'s account is ${updated.active ? 'active' : 'disabled'}.`;
      },
      error: () => this.message = 'Unable to update this customer account.',
    });
  }

  private loadCustomers(): void {
    this.adminData.getCustomers().subscribe({
      next: (customers) => this.customers = customers,
      error: () => this.message = 'Unable to load customers.',
    });
  }
}