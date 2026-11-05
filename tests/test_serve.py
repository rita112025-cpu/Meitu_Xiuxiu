"""Exercise the real HTTP proxy against a temporary local ComfyUI stub."""
import http.client
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from unittest.mock import patch

import serve


class Upstream(BaseHTTPRequestHandler):
    def do_GET(self):
        body = b'{"ok":true}'
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        self.send_response(200)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


class QuietHandler(serve.Handler):
    def log_message(self, *args):
        pass


class ProxyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.upstream = ThreadingHTTPServer(('127.0.0.1', 0), Upstream)
        cls.proxy = ThreadingHTTPServer(('127.0.0.1', 0), QuietHandler)
        for server in (cls.upstream, cls.proxy):
            threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.target = patch.object(serve, 'COMFY', urlsplit(f'http://127.0.0.1:{cls.upstream.server_port}'))
        cls.target.start()

    @classmethod
    def tearDownClass(cls):
        cls.target.stop()
        for server in (cls.proxy, cls.upstream):
            server.shutdown()
            server.server_close()

    def request(self, path, method='GET', headers=None, body=None):
        conn = http.client.HTTPConnection('127.0.0.1', self.proxy.server_port, timeout=5)
        try:
            conn.request(method, path, headers=headers or {}, body=body)
            response = conn.getresponse()
            return response.status, response.read(), dict(response.getheaders())
        finally:
            conn.close()

    def test_allowlisted_get_routes(self):
        for path in ['/system_stats', '/object_info', '/object_info/VHS_LoadVideo', '/history', '/history/job-id', '/queue', '/view?filename=a.mp4']:
            with self.subTest(path=path):
                status, body, headers = self.request('/comfy' + path)
                self.assertEqual(status, 200)
                self.assertEqual(body, b'{"ok":true}')
                self.assertEqual(headers['Cross-Origin-Embedder-Policy'], 'require-corp')

    def test_allowlisted_post_routes(self):
        for path in ['/prompt', '/queue', '/interrupt', '/upload/image']:
            with self.subTest(path=path):
                status, body, _ = self.request('/comfy' + path, 'POST', body=b'payload')
                self.assertEqual((status, body), (200, b'payload'))

    def test_reject_foreign_origins_and_same_site_ports(self):
        for headers in [{'Origin': 'https://evil.example'}, {'Origin': 'null'}, {'Origin': 'http://127.0.0.1:1'}, {'Sec-Fetch-Site': 'same-site'}, {'Sec-Fetch-Site': 'cross-site'}, {'Host': 'evil.example'}]:
            with self.subTest(headers=headers):
                self.assertEqual(self.request('/comfy/prompt', 'POST', headers, b'{}')[0], 403)

    def test_same_origin_is_accepted(self):
        origin = f'http://127.0.0.1:{self.proxy.server_port}'
        self.assertEqual(self.request('/comfy/prompt', 'POST', {'Origin': origin, 'Sec-Fetch-Site': 'same-origin'}, b'{}')[0], 200)

    def test_reject_unlisted_routes(self):
        for path in ['/comfy/free', '/comfy/../../prompt', '/comfy/object_info/../../free', '/.git/config', '/package.json']:
            with self.subTest(path=path):
                self.assertEqual(self.request(path)[0], 404)

    def test_large_request_rejected_before_reading(self):
        self.assertEqual(self.request('/comfy/prompt', 'POST', {'Content-Length': str(5 * 1024 ** 3)})[0], 413)

    def test_upstream_stays_local(self):
        for target in ['http://example.com:8188', 'https://127.0.0.1:8188', 'http://127.0.0.1:8188/path']:
            with self.subTest(target=target), patch.object(serve, 'COMFY', urlsplit(target)):
                with self.assertRaises(ValueError):
                    serve.comfy_target()


if __name__ == '__main__':
    unittest.main()
