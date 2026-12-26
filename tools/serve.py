"""Serve the game on http://localhost:8000 and tell the browser never to cache it.

The plain `py -m http.server` lets the browser keep old copies of files, so after an
update the page can mix an old index.html with new scripts and stop working. This sends
Cache-Control: no-store so every start loads the files as they are now.

    py tools/serve.py [port]
"""
import functools, http.server, os, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Expires", "0")
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
handler = functools.partial(NoCache, directory=root)
print(f"Serving Walk with Jesus at http://localhost:{port} (no caching)")
http.server.ThreadingHTTPServer(("", port), handler).serve_forever()
