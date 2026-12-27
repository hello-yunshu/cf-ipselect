# SPDX-License-Identifier: AGPL-3.0-only
"""Refresh one CF-IPSelect feed via Loon iOS MCP. Python 3.9+."""
import argparse
import getpass
import http.client
import ipaddress
import json
import os
import time

ROOT = "https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/"
VERSIONS = ("0.4.0", "0.5.0", "0.5.1", "0.5.2", "0.7.1")
TOOL = "loon_node_subscription_refresh"


def refresh(host, version, token, connect=http.client.HTTPConnection, verify=None):
    ip = ipaddress.IPv4Address(host)
    if not any(ip in ipaddress.ip_network(n) for n in
               ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "127.0.0.1/32")):
        raise ValueError("需要本机或局域网 IPv4 地址")
    if version not in VERSIONS or not token or not token.isalnum() or not token.isascii():
        raise ValueError("版本或令牌无效")
    headers = {"Authorization": "Bearer " + token, "Content-Type": "application/json",
               "Accept": "application/json, text/event-stream"}

    def rpc(method, params, seq=None):
        request = dict(jsonrpc="2.0", method=method, params=params)
        if seq is not None:
            request["id"] = seq
        conn = connect(str(ip), 9270, timeout=40)
        try:
            conn.request("POST", "/mcp", json.dumps(request), dict(headers))
            res = conn.getresponse()
            if res.status not in (200, 202, 204):
                raise RuntimeError("MCP HTTP " + str(res.status))
            if seq is None:
                return
            if res.getheader("Mcp-Session-Id"):
                headers["Mcp-Session-Id"] = res.getheader("Mcp-Session-Id")
            if "event-stream" in (res.getheader("Content-Type") or ""):
                for line in res:
                    if line.startswith(b"data:"):
                        message = json.loads(line[5:])
                        if message.get("id") == seq:
                            break
                else:
                    raise RuntimeError("MCP 无应答")
            else:
                message = json.loads(res.read(2097152))
            if message.get("id") != seq or "result" not in message:
                raise RuntimeError("MCP 请求失败")
            return message["result"]
        finally:
            conn.close()

    rpc("initialize", dict(protocolVersion="2025-03-26", capabilities={},
                           clientInfo=dict(name="cf-ipselect", version="0.6.0")), 1)
    rpc("notifications/initialized", {})
    if not any(t["name"] == TOOL for t in rpc("tools/list", {}, 2)["tools"]):
        raise RuntimeError("当前设备不支持单订阅刷新")
    url = ROOT + "v" + version + "/loon/feed.txt"
    result = rpc("tools/call", dict(name=TOOL, arguments={"url": url}), 3)
    if result.get("isError"):
        raise RuntimeError("刷新失败，请检查订阅地址和权限")
    details = json.loads(result["content"][0]["text"])
    if not isinstance(details, dict) or details.get("applied") is not True or "error" in details or any(
            details.get(k) is False for k in ("success", "applied", "refreshed")):
        raise RuntimeError("未确认刷新成功")
    if verify:
        reply = rpc("tools/call", dict(name="loon_dns_query",
                    arguments={"host": verify, "type": "A"}), 4)
        dns = json.loads(reply["content"][0]["text"])
        if reply.get("isError") or dns.get("server") != "Host Map" or not dns.get("answers"):
            raise RuntimeError("订阅已刷新，未确认 Host Map，已停止")
        print("Host Map", verify, dns["answers"][0]["value"], flush=True)
    return url


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("host")
    cli.add_argument("--version", choices=VERSIONS, required=True)
    cli.add_argument("--minutes", type=int, choices=[15, 30, 60, 180, 360, 720, 1440])
    cli.add_argument("--verify-domain")
    args = cli.parse_args()
    token = os.getenv("LOON_MCP_TOKEN") or getpass.getpass("Loon MCP token: ")
    try:
        while True:
            print("已请求刷新", refresh(args.host, args.version, token, verify=args.verify_domain), flush=True)
            if not args.minutes:
                break
            time.sleep(args.minutes * 60)
    except KeyboardInterrupt:
        pass
    except RuntimeError as exc:
        cli.exit(1, str(exc) + "\n")
    except (OSError, ValueError, KeyError, TypeError, IndexError, http.client.HTTPException):
        cli.exit(1, "连接或响应异常，已停止。\n")
