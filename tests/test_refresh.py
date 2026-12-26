# SPDX-License-Identifier: AGPL-3.0-only
import http.client
import json
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from tools.refresh import refresh, TOOL


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        req = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.server.calls.append((self.path, req, self.headers))
        if "id" not in req:
            self.send_response(202)
            self.end_headers()
            return
        seq = req["id"]
        result = {1: {}, 2: {"tools": [{"name": self.server.tool}]},
                  3: {"isError": self.server.fail, "content": [{"text": '{"applied":true}'}]}, 4: {"content": [{"text": json.dumps(self.server.dns)}]}}[seq]
        self.send_response(200)
        self.send_header("Mcp-Session-Id", "session")
        self.send_header("Content-Type", "text/event-stream" if seq == 3 else "application/json")
        self.end_headers()
        data = json.dumps(dict(id=seq, result=result))
        if seq == 3:
            data = 'data: {"method":"notice"}\n\ndata: ' + data + '\n\n'
        self.wfile.write(data.encode())


class RefreshTest(unittest.TestCase):
    def setUp(self):
        s = self.server = HTTPServer(("127.0.0.1", 0), Handler)
        s.dns = {"server":"DNS","answers":[]}
        s.calls, s.tool, s.fail = [], TOOL, False
        threading.Thread(target=s.serve_forever, args=(0.01,), daemon=True).start()
        self.addCleanup(s.server_close)
        self.addCleanup(s.shutdown)

    def request(self, host="127.0.0.1", version="0.5.2", verify=None):
        return refresh(host, version, "fixture", lambda h, p, timeout:
                       http.client.HTTPConnection(h, self.server.server_port, timeout=2), verify=verify)

    def test_only_one_feed(self):
        self.request()
        self.assertEqual(len(self.server.calls), 4)
        path, req, headers = self.server.calls[-1]
        self.assertEqual(path, "/mcp")
        self.assertEqual(headers["Mcp-Session-Id"], "session")
        self.assertEqual(req["params"], {"name": "loon_node_subscription_refresh",
            "arguments": {"url": "https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt"}})

    def test_no_global_fallback(self):
        self.server.tool = "update_all"
        with self.assertRaises(RuntimeError):
            self.request()
        self.assertEqual(len(self.server.calls), 3)

    def test_no_retry_on_error(self):
        self.server.fail = True
        with self.assertRaises(RuntimeError):
            self.request()
        self.assertEqual(len(self.server.calls), 4)

    def test_reject_before_network(self):
        for host, version in [("8.8.8.8", "0.5.2"), ("127.0.0.1", "all")]:
            with self.assertRaises(ValueError):
                self.request(host, version)
        self.assertFalse(self.server.calls)

    def test_no_false_positive_from_refresh(self):
        with self.assertRaisesRegex(RuntimeError, "Host Map"):
            self.request(verify="edge.example.com")
        self.assertEqual(self.server.calls[-1][1]["params"]["name"], "loon_dns_query")
