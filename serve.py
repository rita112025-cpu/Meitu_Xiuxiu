"""輕修本機伺服器：只提供網站需要的檔案，並送出跨來源隔離標頭（COOP/COEP）。

用法：python serve.py [埠號，預設 8080]
跨來源隔離讓瀏覽器提供 SharedArrayBuffer，AI 在 CPU（WASM）模式可以使用多執行緒。
"""
import os
import posixpath
import sys
import http.client
import ipaddress
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.abspath(__file__))
TOP_FILES = {'/index.html', '/style.css'}
DIRS = ('/js/', '/assets/')
COMFY = urlsplit(os.environ.get('XIUXIU_COMFY', 'http://127.0.0.1:8188'))


def comfy_target():
    """Keep optional media processing on the user's own machine."""
    host = COMFY.hostname
    if COMFY.scheme != 'http' or COMFY.username or COMFY.password or COMFY.path not in ('', '/') or COMFY.query or COMFY.fragment:
        raise ValueError('XIUXIU_COMFY must be a loopback HTTP origin')
    if host != 'localhost' and not ipaddress.ip_address(host).is_loopback:
        raise ValueError('XIUXIU_COMFY must use a loopback address')
    return host, COMFY.port or 80


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
        '.woff2': 'font/woff2', '.wasm': 'application/wasm',
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def _allowed(self):
        path = posixpath.normpath(unquote(urlsplit(self.path).path))
        if path == '/':
            path = '/index.html'
        if path in TOP_FILES:
            return True
        return path.startswith(DIRS) and os.path.isfile(os.path.join(ROOT, *path.lstrip('/').split('/')))

    def do_GET(self):
        if urlsplit(self.path).path.startswith('/comfy/'):
            return self._proxy()
        if self._allowed():
            if urlsplit(self.path).path == '/':
                self.path = '/index.html'
            super().do_GET()
        else:
            self.send_error(404)

    def do_HEAD(self):
        if self._allowed():
            super().do_HEAD()
        else:
            self.send_error(404)

    def do_POST(self):
        if urlsplit(self.path).path.startswith('/comfy/'):
            return self._proxy()
        self.send_error(404)

    def _proxy(self):
        target = urlsplit(self.path)
        path = target.path.removeprefix('/comfy')
        get_ok = re.fullmatch(r'/(system_stats|object_info(?:/[A-Za-z0-9_-]+)?|history(?:/[A-Za-z0-9-]+)?|queue|view)', path)
        post_ok = path in ('/upload/image', '/prompt', '/queue', '/interrupt')
        if not ((self.command == 'GET' and get_ok) or (self.command == 'POST' and post_ok)):
            return self.send_error(404)
        # A same-site page on another port is still a different origin.
        host = self.headers.get('Host', '')
        allowed_hosts = {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}
        if host not in allowed_hosts or self.headers.get('Sec-Fetch-Site', 'none') not in ('same-origin', 'none'):
            return self.send_error(403)
        if self.headers.get('Origin') not in (None, 'http://' + host):
            return self.send_error(403)
        if self.headers.get('Transfer-Encoding'):
            return self.send_error(400, 'Chunked uploads are not supported')
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 <= length <= 4 * 1024 ** 3:
                return self.send_error(413)
        except ValueError:
            return self.send_error(400)
        upstream = None
        started = False
        try:
            upstream = http.client.HTTPConnection(*comfy_target(), timeout=120)
            upstream.putrequest(self.command, path + ('?' + target.query if target.query else ''))
            upstream.putheader('Content-Length', str(length))
            upstream.putheader('Content-Type', self.headers.get('Content-Type', 'application/json'))
            upstream.endheaders()
            remaining = length
            while remaining:
                block = self.rfile.read(min(65536, remaining))
                if not block:
                    raise ConnectionError('Incomplete upload')
                upstream.send(block)
                remaining -= len(block)
            response = upstream.getresponse()
            self.send_response(response.status)
            for name in ('Content-Type', 'Content-Length', 'Content-Disposition'):
                if response.getheader(name):
                    self.send_header(name, response.getheader(name))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            started = True
            while block := response.read(65536):
                self.wfile.write(block)
        except (OSError, ValueError, http.client.HTTPException):
            if not started:
                self.send_error(502, 'Local ComfyUI is unavailable')
        finally:
            if upstream:
                upstream.close()

    def end_headers(self):
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        super().end_headers()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    with ThreadingHTTPServer(('127.0.0.1', port), Handler) as server:
        server.serve_forever()
