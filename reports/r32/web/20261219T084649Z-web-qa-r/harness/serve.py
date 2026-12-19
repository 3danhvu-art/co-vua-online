import http.server,pathlib,urllib.parse,sys
trees=['b','F','FW','SLIDE','SS','RP']
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  u=urllib.parse.urlsplit(self.path);v=urllib.parse.parse_qs(u.query).get('qa',[sys.argv[2]])[0];assert v in trees
  name=u.path.lstrip('/'); roots=[pathlib.Path(t)/'web'/'.q-assets' for t in [v]+trees];assert '..' not in pathlib.PurePosixPath(name).parts
  path=next((r/name for r in roots if (r/name).is_file()),None) if '.' in pathlib.Path(name).name else roots[0]/'index.html'
  if not path or not path.is_file():self.send_error(404);return
  self.send_response(200);self.send_header('Content-Type',self.guess_type(str(path)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(path.read_bytes())
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
