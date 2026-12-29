"""Optional loopback-only control for synthetic GET requests. Serve no user files."""
from __future__ import annotations

import argparse
import time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

from office_html import ASSETS, build


def serve(out,seconds=180):
    out.mkdir(parents=False,exist_ok=False)
    resources={
        "/fixed.json":("application/json",b'{"sample":42}'),
        "/icon.png":("image/png",(ASSETS/"test-pattern.png").read_bytes()),
        "/features":("text/html; charset=utf-8",(ASSETS/"features.html").read_bytes()),
    }

    class Control(BaseHTTPRequestHandler):
        def log_message(self,*args):
            pass

        def do_GET(self):
            if self.path not in resources or self.headers.get("Host")!=host:
                self.send_error(404)
                return
            kind,data=resources[self.path]
            self.send_response(200)
            self.send_header("Content-Type",kind)
            self.send_header("Content-Length",str(len(data)))
            self.send_header("Cache-Control","no-store")
            self.send_header("Access-Control-Allow-Origin","*")
            self.end_headers()
            self.wfile.write(data)
            print(time.strftime("%H:%M:%S"), "GET", self.path,flush=True)

    with HTTPServer(("127.0.0.1",0),Control) as srv:
        srv.timeout=.5
        host=f"127.0.0.1:{srv.server_port}"
        address="http://"+host
        html=(ASSETS/"loopback.template.html").read_text("utf-8").replace("@base@",address)
        resources["/control"]=("text/html; charset=utf-8",html.encode("utf-8"))
        source=out/"control.html"
        source.write_text(html,encoding="utf-8",newline="\n")
        for suffix in ("pptx","xlsx","docx"):
            build([source],out/("control."+suffix))
        print(f"Open {address}/control in your browser, then open each document separately.",flush=True)
        print(f"Optional benchmark: {address}/features. Stop with Ctrl+C. Timeout {seconds} s.",flush=True)
        until=time.monotonic()+seconds
        try:
            while time.monotonic()<until:
                srv.handle_request()
        except KeyboardInterrupt:
            pass


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("dest",type=Path,help="New folder for the transient local tests")
    p.add_argument("--seconds",type=int,default=180)
    a=p.parse_args()
    if not 1<=a.seconds<=900:
        p.error("Choose 1 to 900 seconds")
    serve(a.dest,a.seconds)

