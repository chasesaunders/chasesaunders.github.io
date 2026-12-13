exports.travel = async (req, res) => {
  const tripsEndpoint = new URL('/api/trips', `${req.protocol}://${req.get('host')}`);
  const location = String(req.query.location || '').trim();
  const maxPrice = String(req.query.maxPrice || '').trim();
  if (location) tripsEndpoint.searchParams.set('location', location);
  if (maxPrice) tripsEndpoint.searchParams.set('maxPrice', maxPrice);

  try {
    const response = await fetch(tripsEndpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Trips API returned HTTP ${response.status}`);
    }

    const trips = await response.json();
    if (!Array.isArray(trips)) {
      return res.status(502).send('The trips service returned invalid data.');
    }

    return res.render('travel', { title: 'Travlr Getaways', trips, filters: { location, maxPrice } });
  } catch (error) {
    return res.status(500).send('Unable to load trips. Please try again later.');
  }
};
