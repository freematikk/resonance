"""Run a loopback-only listener serving the single offline file."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
file = Path(__file__).resolve().parent.parent / 'Resonance.html'

class Museum(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0] not in ('/', '/Resonance.html'):
            self.send_error(404)
            return
        page = file.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(page)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(page)

if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 8749), Museum) as server:
        print('Resonance is ready at http://127.0.0.1:8749/', flush=True)
        server.serve_forever()
