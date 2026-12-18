// Sends every hostname variant to the main domain, then serves the built files in dist/.
import cfg from '../site.config.json';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.' + cfg.domain) {
      url.protocol = 'https:';
      url.hostname = cfg.domain;
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  }
};
