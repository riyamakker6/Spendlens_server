function isProductionEnv() {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
}

function getSessionCookieOptions() {
  const prod = isProductionEnv();
  return {
    path: '/',
    httpOnly: true,
    secure: prod,
    sameSite: prod ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

module.exports = {
  isProductionEnv,
  getSessionCookieOptions,
};
