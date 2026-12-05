const { send, authed } = require('./_lib');

module.exports = async (req, res) => {
  send(res, 200, {
    loggedIn: authed(req),
    ready: { password: !!process.env.ADMIN_PASSWORD, github: !!process.env.GITHUB_TOKEN },
  });
};
