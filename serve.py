# Local test server that never lets the browser cache the page or its scripts,
# so an edit always shows up on the next reload (python -m http.server lets Chrome
# keep stale copies of js/*.js, which mixes old and new code).
#   python serve.py            → http://localhost:8000
import http.server, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
http.server.ThreadingHTTPServer(('', port), NoCache).serve_forever()
