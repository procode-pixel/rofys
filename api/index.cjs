let mod;
module.exports = async function handler(req, res) {
  if (!mod) mod = await import('../server.js');
  return mod.handle(req, res);
};
