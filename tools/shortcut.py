# SPDX-License-Identifier: AGPL-3.0-only
"""Generate an unsigned Shortcuts template without any device credentials."""
import argparse
import plistlib
from pathlib import Path

URL = "http://127.0.0.1:9270/mcp"
FEED = "https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt"
BODY = {"jsonrpc": "2.0", "id": 7, "method": "tools/call",
        "params": {"name": "loon_node_subscription_refresh", "arguments": {"url": FEED}}}


def field(kind, value):
    return {"WFSerializationType": kind, "Value": value}


def text(value):
    return field("WFTextTokenString", {"string": str(value), "attachmentsByRange": {}})


def dictionary(data):
    items = []
    for key, value in data.items():
        nested = isinstance(value, dict)
        items.append({"WFItemType": 1 if nested else 3 if isinstance(value, int) else 0,
                      "WFKey": text(key), "WFValue": dictionary(value) if nested else text(value)})
    return field("WFDictionaryFieldValue", {"WFDictionaryFieldValueItems": items})


def workflow(version="0.5.2"):
    if version not in ("0.4.0", "0.5.2", "0.7.1"):
        raise ValueError("Unsupported feed")
    body = {**BODY, "params": {**BODY["params"], "arguments": {"url": FEED.replace("0.5.2", version)}}}
    headers = {"Authorization": "Bearer REPLACE_ME", "Accept": "application/json, text/event-stream",
               "Content-Type": "application/json"}
    post = {"WFURL": URL, "WFHTTPMethod": "POST", "WFHTTPBodyType": "JSON",
            "WFHTTPHeaders": dictionary(headers), "WFJSONValuesDictionaryFieldValue": dictionary(body)}
    return {"WFWorkflowClientVersion": "2600", "WFWorkflowMinimumClientVersion": 900,
            "WFWorkflowIcon": {"WFWorkflowIconGlyphNumber": 59511, "WFWorkflowIconStartColor": 4282601983},
            "WFWorkflowTypes": [], "WFWorkflowInputContentItemClasses": [],
            "WFWorkflowActions": [
                {"WFWorkflowActionIdentifier": "is.workflow.actions.comment",
                 "WFWorkflowActionParameters": {"WFCommentActionText":
                     f"仅刷新 CF-IPSelect v{version} feed。请在请求头 Authorization 中替换 REPLACE_ME，保留 Bearer 和空格。填写后请勿分享。"}},
                {"WFWorkflowActionIdentifier": "is.workflow.actions.downloadurl",
                 "WFWorkflowActionParameters": post}]}


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--version", choices=["0.4.0", "0.5.2", "0.7.1"], default="0.5.2")
    version = cli.parse_args().version
    Path(f"CF-IPSelect-{version}.shortcut").write_bytes(plistlib.dumps(workflow(version)))
