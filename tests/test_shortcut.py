# SPDX-License-Identifier: AGPL-3.0-only
import plistlib
import unittest
from tools.shortcut import workflow


def unpack(field):
    if field["WFSerializationType"] == "WFTextTokenString":
        return field["Value"]["string"]
    return {unpack(item["WFKey"]): (int(unpack(item["WFValue"])) if item["WFItemType"] == 3
                                   else unpack(item["WFValue"]))
            for item in field["Value"]["WFDictionaryFieldValueItems"]}


class ShortcutTest(unittest.TestCase):
    def test_local_single_feed(self):
        actions = plistlib.loads(plistlib.dumps(workflow()))["WFWorkflowActions"]
        self.assertEqual([a["WFWorkflowActionIdentifier"] for a in actions],
                         ["is.workflow.actions.comment", "is.workflow.actions.downloadurl"])
        post = actions[-1]["WFWorkflowActionParameters"]
        self.assertEqual(post["WFURL"], "http://127.0.0.1:9270/mcp")
        self.assertEqual(post["WFHTTPMethod"], "POST")
        self.assertEqual(unpack(post["WFHTTPHeaders"])["Authorization"], "Bearer REPLACE_ME")
        self.assertEqual(unpack(post["WFJSONValuesDictionaryFieldValue"]), {
            "jsonrpc": "2.0", "method": "tools/call", "id": 7,
            "params": {"name": "loon_node_subscription_refresh", "arguments": {
                "url": "https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt"}}})

    def test_legacy_feed_only_changes_version(self):
        default = plistlib.dumps(workflow())
        self.assertEqual(plistlib.dumps(workflow("0.4.0")), default.replace(b"0.5.2", b"0.4.0"))
        with self.assertRaises(ValueError):
            workflow("all")
