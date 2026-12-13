const path = require('path');

exports.index = (req, res) => {
  res.sendFile('index.html', { root: path.join(__dirname, '..', 'public') });
};
