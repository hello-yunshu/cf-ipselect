# CF-IPSelect · Loon

把一个 Cloudflare WS + TLS 订阅节点扩展为多个 IPv4 候选，保留原节点，按手机当前网络质量选择入口。只影响选择了对应策略组的流量。无需路由器、MCP 或自建服务器。

**v0.2.0 预览版** · [安装解析器](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.2.0/loon/CF-IPSelect.lpx) · [可选智能调度](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.2.0/loon/CF-IPSelect-Scheduler.lpx) · [版本说明](CHANGELOG.md)

## 使用前

在新版 Loon 中使用原生纯文本订阅，每行一个节点。目标域名只对应一个节点，端口 443，WS + TLS，host、tls-name 和服务器域名三者相同，保持证书校验。支持 VMess、VLESS（显式 over-tls=true）和 Trojan。真机验证用的是虚构 VMess 节点。不支持固定 IP、手填节点、Base64、分享链接、配置章节和串联其他解析器。

```ini
Demo = vmess,node.example.com,443,aes-128-gcm,"00000000-0000-4000-8000-000000000001",transport=ws,path=/ws,host=node.example.com,over-tls=true,tls-name=node.example.com,skip-cert-verify=false
```

## 安装和升级

1. 备份配置，先在测试配置中试用。解析器有权读取整个订阅，建议先审阅 [parser.js](loon/parser.js)。在插件页添加上面的解析器原始链接。旧版本使用固定版本地址，升级时请改用新版链接，重新绑定并检查来源开关。不要同时启用两个同名版本。
2. 在节点订阅中启用解析器，选择 CF-IPSelect，填服务器域名（不要带协议、端口或路径）。将订阅命名为 CFISFeed，或把下面示例中的 CFISFeed 换成实际名称。
3. 按需开启一个或多个来源，保存并刷新订阅。确认列表中有原节点和 CFIS- 开头的候选。只有原节点时检查 DNS、订阅格式和证书设置，稍后再刷新。不要关闭证书验证。
4. 从下面两种方式中选一种，将示例的过滤器和策略组分别合并到现有同名章节。先添加过滤器，再添加组。先实测候选可用，再把业务分流指向该组。其他宽泛的过滤规则也可能包含新增节点，请一并检查。

### A · 原生测速

使用 [groups.conf](loon/groups.conf) 的 CFISAuto。Loon URL-Test 默认每 900 秒比较全部候选，切换容差 80 毫秒。无需安装调度插件。

### B · 智能复验

使用 [smart.conf](loon/smart.conf) 的 CFISSmart 手动组，安装上面的独立调度插件。仅将同一域名的 CFIS 候选放入这个专用组。请先检查其他脚本，再决定是否打开 Loon 脚本总开关。总开关关闭时定时检查不工作。

- 默认 Cron 为 `*/15 * * * *`。节能可设为 `*/30 * * * *`，性能可设为 `*/5 * * * *`。网络变化是独立开关，触发后等待 10 秒重新比较，默认容差 80 毫秒。实际触发受隧道运行和 iOS 调度影响。
- 首次、候选集合变化或距上次成功全测满 24 小时后，在下一轮比较全部候选。其余轮次先测当前节点，成功且耗时不超过 1500 毫秒就复用。高级设置可调整阈值、容差与全测周期。复验失败才扩展比较，并发最多 3，单请求 4 秒，切换前复测。全部失败、候选变化或发现手动选择被改动时不主动切换。候选最多 16 个。脚本只切换 CFISSmart，不更新订阅或改写全局 Host。
- 两种方式均通过候选节点请求 Google generate_204，测量整条代理链路的请求时间。智能脚本要求 HTTPS 204，禁用重定向及 Cookie。不要在同一组候选上同时运行两种方式。未验证真实账号连通、切换时的长连接连续性或所有后台状态。

## 来源与更新

| 解析预设 | 候选上限 | 候选轮换 | 来源缓存 |
| --- | ---: | ---: | ---: |
| 节能 | 4 | 6 小时 | 12 小时 |
| 智能 | 8 | 3 小时 | 6 小时 |
| 性能 | 12 | 1 小时 | 3 小时 |
| 自定义 | 2–16 | 1–12 小时 | 3–24 小时 |

**订阅刷新才执行 Parser**。表中的时间是轮换窗口和缓存有效期，不能强制 Loon 按时刷新订阅。请在 Loon 配置订阅更新，或手动刷新。解析预设不会更改独立调度插件的 Cron。

- 先检查 A 记录全部属于内置的 [Cloudflare IPv4 网段](https://www.cloudflare.com/ips-v4)。DNS 失败重试一次，仍失败或存在非 CF 地址则返回原订阅。始终保留原节点，候选组为空时需要手动切回。
- 可选官方网段抽样、DustinWin 综合及三网、IPDB、LancelotRar、svip-s。附加来源默认全关。抽样地址未经验活，只有策略组测速后才知道是否可用。每轮按 DNS、官方抽样和所选社区来源的顺序轮流取一个，去重后补足。上限比来源数小时靠前来源优先。
- 来源并发 1–4，单源超时 1.5–4 秒。解析器尽量在 7.2 秒内使用已有结果。只解析不超过 65536 字符响应的前 512 行，每源最多缓存 64 个有效地址。请求失败可使用默认最多 72 小时内的旧缓存，可关闭过期复用。不要将缓存候选当作已验证结果。
- 仅直连固定 HTTPS 来源，不发送订阅、节点密码或目标域名。来源可见设备出口 IP，DNS 解析器可见域名。候选副本包含凭据，勿公开导出。只用于有权访问的服务。

## 回退和测试

先切回原节点，关闭调度插件，移除业务引用、测试组与过滤器。关闭订阅解析器并刷新，再移除插件。两个插件均不写入全局 Host。

运行 `node --test tests/parser.test.js`。参考 [Loon 订阅](https://nsloon.app/docs/Node/subscription/) 和 [脚本规则](https://nsloon.app/docs/Script/script_v2/)。独立社区项目，与 Cloudflare 和 Loon 无隶属关系。

Copyright 2026 hello-yunshu. [GNU AGPL 第三版](LICENSE)（AGPL-3.0-only）。
