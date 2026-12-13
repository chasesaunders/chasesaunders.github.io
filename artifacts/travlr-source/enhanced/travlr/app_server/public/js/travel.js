(() => {
  const tokenKey = 'travlrCustomerToken';
  const userKey = 'travlrCustomerUser';
  const signedOut = document.getElementById('signed-out');
  const signedIn = document.getElementById('signed-in');
  const message = document.getElementById('account-message');
  const itineraryList = document.getElementById('itinerary-list');
  if (!signedOut || !signedIn || !message || !itineraryList) return;

  const setMessage = (text) => {
    message.textContent = text;
  };

  const request = async (url, options = {}) => {
    const token = sessionStorage.getItem(tokenKey);
    const headers = new Headers(options.headers || {});
    if (options.body) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(url, { ...options, headers });
    const body = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(body?.message || 'The request could not be completed.');
    return body;
  };

  const loadItinerary = async () => {
    itineraryList.replaceChildren();
    const reservations = await request('/api/reservations/mine');
    if (!reservations.length) {
      const empty = document.createElement('li');
      empty.textContent = 'You do not have any reservations yet.';
      itineraryList.append(empty);
      return;
    }
    reservations.forEach((reservation) => {
      const item = document.createElement('li');
      const departure = new Date(reservation.departureDate).toLocaleDateString(undefined, { timeZone: 'UTC' });
      item.append(document.createTextNode(`${reservation.tripName} at ${reservation.resort} · ${departure} · ${reservation.travelers} traveler(s) · ${reservation.status} `));
      if (reservation.status === 'confirmed') {
        const cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.textContent = 'Cancel reservation';
        cancel.addEventListener('click', async () => {
          try {
            await request(`/api/reservations/${reservation._id}`, { method: 'DELETE' });
            await loadItinerary();
            setMessage('Reservation cancelled.');
          } catch (error) {
            setMessage(error.message);
          }
        });
        item.append(cancel);
      }
      itineraryList.append(item);
    });
  };

  const showSession = async () => {
    const token = sessionStorage.getItem(tokenKey);
    signedOut.hidden = Boolean(token);
    signedIn.hidden = !token;
    if (!token) return;
    try {
      const user = JSON.parse(sessionStorage.getItem(userKey) || 'null');
      document.getElementById('customer-name').textContent = user?.name || 'customer';
      await loadItinerary();
    } catch {
      sessionStorage.removeItem(tokenKey);
      sessionStorage.removeItem(userKey);
      signedOut.hidden = false;
      signedIn.hidden = true;
    }
  };

  document.querySelectorAll('[data-account-action]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const action = form.dataset.accountAction;
      const payload = Object.fromEntries(new FormData(form));
      try {
        const result = await request(`/api/${action}`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (result.user.role !== 'customer') throw new Error('Use the administrator sign-in page.');
        sessionStorage.setItem(tokenKey, result.token);
        sessionStorage.setItem(userKey, JSON.stringify(result.user));
        form.reset();
        setMessage(action === 'register' ? 'Account created.' : 'Signed in.');
        await showSession();
      } catch (error) {
        setMessage(error.message);
      }
    });
  });

  document.querySelectorAll('.reserve-trip').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!sessionStorage.getItem(tokenKey)) {
        setMessage('Sign in or create an account before reserving a trip.');
        document.getElementById('account-area').scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const travelers = Number(window.prompt('How many travelers? (1-12)', '1'));
      if (!Number.isInteger(travelers) || travelers < 1 || travelers > 12) return;
      try {
        await request('/api/reservations', {
          method: 'POST',
          body: JSON.stringify({ tripCode: button.dataset.tripCode, travelers }),
        });
        await showSession();
        setMessage('Trip reserved. Your itinerary is updated below.');
        document.getElementById('account-area').scrollIntoView({ behavior: 'smooth' });
      } catch (error) {
        setMessage(error.message);
      }
    });
  });

  document.getElementById('refresh-itinerary').addEventListener('click', async () => {
    try {
      await loadItinerary();
      setMessage('Itinerary updated.');
    } catch (error) {
      setMessage(error.message);
    }
  });

  document.getElementById('sign-out').addEventListener('click', () => {
    sessionStorage.removeItem(tokenKey);
    sessionStorage.removeItem(userKey);
    itineraryList.replaceChildren();
    setMessage('Signed out.');
    showSession();
  });

  showSession();
})();