# iPhone 单订阅刷新实验

在 iPhone 上使用系统快捷指令定时向本机 Loon MCP 请求刷新。无需电脑常驻。要求 Loon 开放 MCP 且提供 loon_node_subscription_refresh，锁屏或切到后台时必须仍能响应。已验证单次 HTTP 请求格式及 Loon 映射，尚未在 iOS 快捷指令中验收导入和锁屏执行。

1. 先安装 [v0.5.2 解析器](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/CF-IPSelect-Host.lpx)，填写公开节点域名。仅把 [v0.5.2 独立 feed](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt) 绑定到它，手动刷新确认可用。若已绑定 v0.4.0 独立订阅，可直接使用 CF-IPSelect-0.4.0.shortcut。请按 feed.txt 的 URL 选择同版本模板，仅导入一份。
2. 在 iPhone 打开已签名的 .shortcut 文件并添加快捷指令。开启 Loon MCP。优先限制为本机访问。如果开启后也向局域网开放管理端口，只在可信网络使用。请求地址始终为 http://127.0.0.1:9270/mcp。不要把令牌发给他人。快捷指令中的请求头是明文，可能经 iCloud 同步，填写后勿分享或导出。
3. 编辑快捷指令，在“获取 URL 内容”的请求头 Authorization 中把 REPLACE_ME 替换为当前 MCP 令牌，保留 Bearer 和一个空格。运行一次，确认返回 result.isError 为 false，再核对 Loon 的订阅刷新时间和目标域名的 Host Map。401 表示需要检查令牌。连接失败时检查本机 MCP 服务。只要手动验收未通过就不要启用定时任务。
4. 在快捷指令的“自动化”中选择“特定时间”，选择每天和立即运行，执行此快捷指令。先在锁屏状态测试一次。插件 Cron 可保持关闭，解析器在订阅刷新时自行测速。
5. 停用时删除个人自动化、移除含令牌的快捷指令，关闭无需使用的 MCP 服务。令牌一旦泄露应更换。

## 手动创建（以下示例为 v0.5.2）

创建“获取 URL 内容”操作，地址如上，方法 POST，请求头 Authorization 如上，Accept 填 application/json, text/event-stream，Content-Type 填 application/json。请求体选择 JSON，params 和 arguments 使用字典，id 使用数字，其余叶子字段使用文本。

```json
{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"loon_node_subscription_refresh","arguments":{"url":"https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt"}}}
```
