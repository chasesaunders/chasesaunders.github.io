const parseTripPrice = (value) => {
  const raw = String(value).trim();
  if (!/^\$?\s*(?:(?:\d{1,3}(?:,\d{3})+)|\d+)(?:\.\d{1,2})?$/.test(raw)) return null;
  const normalized = raw.replace(/[$,\s]/g, '');
  const price = Number(normalized);
  return Number.isFinite(price) ? price : null;
};

module.exports = parseTripPrice;
