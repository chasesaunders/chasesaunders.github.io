const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');

process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/travlr_test';
process.env.JWT_SECRET = 'travlr-test-secret-with-more-than-32-characters';

const mongoose = require('mongoose');
const app = require('../app');
const Trip = require('../app_api/models/travlr');
const User = require('../app_api/models/user');
const Reservation = require('../app_api/models/reservation');

let server;
let baseUrl;
let trip;

const callApi = async (path, { method = 'GET', token, body } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = response.status === 204 ? null : await response.json();
  return { response, data };
};

before(async () => {
  await mongoose.connection.asPromise();
  await Promise.all([Trip.deleteMany({}), User.deleteMany({}), Reservation.deleteMany({})]);
  trip = await Trip.create({
    code: 'TEST-ISLAND',
    name: 'Test Island Escape',
    length: '7 days',
    start: new Date('2030-04-15T00:00:00.000Z'),
    resort: 'Reef Bay',
    perPerson: '$750',
    image: 'reef1.jpg',
    description: 'Integration test trip.',
  });
  const administrator = new User({
    name: 'Test Administrator',
    email: 'admin-test@example.com',
    role: 'admin',
  });
  administrator.setPassword('correct-horse-test-password');
  await administrator.save();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await Promise.all([Trip.deleteMany({}), User.deleteMany({}), Reservation.deleteMany({})]);
  await mongoose.disconnect();
});

test('customer and administrator workflows are authenticated and persisted', async () => {
  const homePage = await fetch(`${baseUrl}/`);
  const homeMarkup = await homePage.text();
  assert.equal(homePage.status, 200);
  assert.match(homeMarkup, /Find Your Next Coastal Escape/);
  assert.doesNotMatch(homeMarkup, /website template|Integer magna leo|In hac habitasse/);
  assert.match(homeMarkup, /href="\/travel">Travel<\/a>/);
  assert.match(homeMarkup, /href="\/travel"><img src="images\/dive-site\.png"/);
  assert.match(homeMarkup, /href="\/meals\.html"><img src="images\/food\.png"/);

  const legacyTravelPage = await fetch(`${baseUrl}/travel.html`, { redirect: 'manual' });
  assert.equal(legacyTravelPage.status, 302);
  assert.equal(legacyTravelPage.headers.get('location'), '/travel');

  const roomsPage = await fetch(`${baseUrl}/rooms.html`);
  const roomsMarkup = await roomsPage.text();
  assert.equal(roomsPage.status, 200);
  assert.match(roomsMarkup, /A generous room for guests who want a comfortable place to unwind/);
  assert.doesNotMatch(roomsMarkup, /website template|Sed et augue lorem|Cras dui sapien/i);

  const newsPage = await fetch(`${baseUrl}/news.html`);
  const newsMarkup = await newsPage.text();
  assert.equal(newsPage.status, 200);
  assert.match(newsMarkup, /Enjoy a day on the water/);
  assert.doesNotMatch(newsMarkup, /website template|Sed et augue lorem|Integer magna leo/i);

  const travelPage = await fetch(`${baseUrl}/travel`);
  const travelMarkup = await travelPage.text();
  assert.equal(travelPage.status, 200);
  assert.match(travelMarkup, /Departing Apr 15, 2030/);
  assert.match(travelMarkup, /Create an account/);

  const search = await callApi('/api/trips?location=reef&maxPrice=800');
  assert.equal(search.response.status, 200);
  assert.equal(search.data.length, 1);
  assert.equal(search.data[0].code, trip.code);

  const invalidSearch = await callApi('/api/trips?maxPrice=invalid');
  assert.equal(invalidSearch.response.status, 400);

  const registration = await callApi('/api/register', {
    method: 'POST',
    body: { name: 'Test Customer', email: 'customer-test@example.com', password: 'correct-customer-password' },
  });
  assert.equal(registration.response.status, 201);
  assert.equal('hash' in registration.data.user, false);
  assert.equal('salt' in registration.data.user, false);
  const customerToken = registration.data.token;

  const deniedTripChange = await callApi('/api/trips', {
    method: 'POST',
    body: { code: 'FORBIDDEN' },
  });
  assert.equal(deniedTripChange.response.status, 401);

  const invalidToken = await callApi('/api/admin/customers', { token: 'not.a.valid.jwt' });
  assert.equal(invalidToken.response.status, 401);

  const customerLogin = await callApi('/api/login', {
    method: 'POST',
    body: { email: 'customer-test@example.com', password: 'correct-customer-password' },
  });
  assert.equal(customerLogin.response.status, 200);
  assert.equal(customerLogin.data.user.role, 'customer');

  const rejectedLogin = await callApi('/api/login', {
    method: 'POST',
    body: { email: 'customer-test@example.com', password: 'incorrect-password' },
  });
  assert.equal(rejectedLogin.response.status, 401);

  const booking = await callApi('/api/reservations', {
    method: 'POST',
    token: customerToken,
    body: { tripCode: trip.code, travelers: 2 },
  });
  assert.equal(booking.response.status, 201);
  assert.equal(booking.data.pricePerPerson, 750);

  const itinerary = await callApi('/api/reservations/mine', { token: customerToken });
  assert.equal(itinerary.response.status, 200);
  assert.equal(itinerary.data.length, 1);

  const cancelled = await callApi(`/api/reservations/${booking.data._id}`, {
    method: 'DELETE',
    token: customerToken,
  });
  assert.equal(cancelled.response.status, 200);
  assert.equal(cancelled.data.status, 'cancelled');

  const customerTripChange = await callApi('/api/trips', {
    method: 'POST',
    token: customerToken,
    body: { code: 'FORBIDDEN' },
  });
  assert.equal(customerTripChange.response.status, 403);

  const adminLogin = await callApi('/api/login', {
    method: 'POST',
    body: { email: 'admin-test@example.com', password: 'correct-horse-test-password' },
  });
  assert.equal(adminLogin.response.status, 200);
  const adminToken = adminLogin.data.token;

  const forbiddenCustomers = await callApi('/api/admin/customers', { token: customerToken });
  assert.equal(forbiddenCustomers.response.status, 403);

  const customers = await callApi('/api/admin/customers', { token: adminToken });
  assert.equal(customers.response.status, 200);
  assert.equal(customers.data.length, 1);
  const customerStatus = await callApi(`/api/admin/customers/${customers.data[0]._id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { active: false },
  });
  assert.equal(customerStatus.response.status, 200);
  assert.equal(customerStatus.data.active, false);

  const disabledCustomerRequest = await callApi('/api/reservations/mine', { token: customerToken });
  assert.equal(disabledCustomerRequest.response.status, 401);

  const updated = await callApi(`/api/trips/${trip.code}`, {
    method: 'PUT',
    token: adminToken,
    body: { ...trip.toObject(), name: 'Updated Test Escape' },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.name, 'Updated Test Escape');

  const deleted = await callApi(`/api/trips/${trip.code}`, { method: 'DELETE', token: adminToken });
  assert.equal(deleted.response.status, 204);
});