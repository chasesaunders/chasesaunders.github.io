exports.travel = async (req, res) => {
  const tripsEndpoint = new URL('/api/trips', `${req.protocol}://${req.get('host')}`);
  const location = String(req.query.location || '').trim();
  const maxPrice = String(req.query.maxPrice || '').trim();
  const limit = String(req.query.limit || '10').trim();
  if (location) tripsEndpoint.searchParams.set('location', location);
  if (maxPrice) tripsEndpoint.searchParams.set('maxPrice', maxPrice);
  tripsEndpoint.searchParams.set('limit', limit);
  if (typeof req.query.cursor === 'string') {
    tripsEndpoint.searchParams.set('cursor', req.query.cursor);
  }
  if (typeof req.query.beforeCursor === 'string') {
    tripsEndpoint.searchParams.set('beforeCursor', req.query.beforeCursor);
  }

  try {
    const response = await fetch(tripsEndpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Trips API returned HTTP ${response.status}`);
    }

    const page = await response.json();
    if (!page || !Array.isArray(page.items)) {
      return res.status(502).send('The trips service returned invalid data.');
    }

    const pageHref = (field, cursor) => {
      if (!cursor) return null;
      const params = new URLSearchParams();
      if (location) params.set('location', location);
      if (maxPrice) params.set('maxPrice', maxPrice);
      params.set('limit', String(page.limit));
      params.set(field, cursor);
      return `/travel?${params}`;
    };

    return res.render('travel', {
      title: 'Travlr Getaways',
      trips: page.items,
      filters: { location, maxPrice },
      previousPageHref: pageHref('beforeCursor', page.previousCursor),
      nextPageHref: pageHref('cursor', page.nextCursor),
    });
  } catch (error) {
    return res.status(500).send('Unable to load trips. Please try again later.');
  }
};
