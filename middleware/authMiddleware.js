//Validation middleware to check if user is authenticated
const authMiddleware = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  return res.redirect('/');
};

module.exports = authMiddleware;
