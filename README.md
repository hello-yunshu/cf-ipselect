<img src="assets/cf-ipselect-128.png" width="84" alt="CF-IPSelect" align="left">

# CF-IPSelect · Loon

在手机上为 Cloudflare 节点域名测速，刷新独立订阅时更新 Host。无需改动原节点。

**云云朮** · [GitHub](https://github.com/hello-yunshu) · [X @yunyunyshu](https://x.com/yunyunyshu) · [反馈问题](https://github.com/hello-yunshu/cf-ipselect/issues)

## 首次安装 · v0.8.6 正式版

**请先导入公共订阅，再安装插件。** 所有人共用同一个订阅地址。文件只含一个本机占位节点，个人域名和测速结果不会写入公共订阅。

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.8.6%2Floon%2FCF-IPSelect-Host.lpx)，填写节点服务器域名并保存，多个域名用空格分隔。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。

**已有独立订阅** 可直接跳过第 1 步。升级后只保留一个 Host 插件，检查绑定并刷新。新版兼容旧版 `cfis` 文件。

**导入页打不开？** 长按 [公共订阅](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.7.1/loon/feed.txt) 或 [插件文件](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.8.6/loon/CF-IPSelect-Host.lpx)，复制链接后粘贴到 Loon 对应的添加页面。

订阅刷新时应用 Host，后台预测速仅更新缓存。基础功能无需 MCP、快捷指令或脚本总开关。

## 插件更新与默认设置

[安装跟随主分支的版本](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fmain%2Floon%2FCF-IPSelect-Host.lpx) · [复制长期插件地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/main/loon/CF-IPSelect-Host.lpx)

固定版只更新同一版本的资源。长期地址在 Loon 更新插件时读取主分支，可能包含尚未发布的改动。只选一种安装方式。更换地址前记下参数，保留独立订阅。刷新订阅只触发测速和映射，不能升级插件。插件不会主动检查或安装新版本，Loon 自动更新周期未确认。

v0.8.6 起「使用第三方 IP」和「切换网络后重测」默认开启。候选不足时直连 GitHub 下载 DustinWin BestCF 列表，请求不携带节点域名，来源可以看到出口 IP。换网重测需要 Loon 脚本总开关，开启后也会影响其他脚本。定时预测速、Fake-IP 回退和提醒仍默认关闭。升级时已有设置可能保留。

## 查看最近 20 次订阅解析

在 Loon 脚本调试中运行 [status.js](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/status-v1/loon/status.js)，参数填写一个已配置的域名。脚本只读取本机记录，不发送请求。每个域名最多保存 20 条，包含设备本地时间、相邻启动间隔（时:分:秒）、选中 IP、首项耗时和缓存复用情况。旧版只有最近一次记录，不能补齐历史。

手动刷新、自动刷新和预解析均可能触发解析器。后台定时测速和网络切换测速单独显示，不计入解析间隔。下载失败或解析器未运行时没有对应记录。观察自动更新时，请避免手动刷新和预览，间隔只能反映实际执行情况。

状态脚本也接受 JSON 参数，例如 `{"domain":"a.example.com","startedAt":1798379351635}`。请用 Loon 管理接口当前返回的毫秒时间戳替换示例值。提供启动时间时只统计本次启动后的间隔，否则使用全部记录。至少有 4 个正间隔才显示中位数，超过中位数两倍的间隔仅提示复核。脚本不会根据间隔猜测停机时间或网络类型。

## 多域名与多 IP

域名栏可填 `a.example.com b.example.com`，支持空格、逗号或分号，忽略重复项，最多取前 3 个有效域名。每个域名独立检查 DNS、测速和缓存，失败的域名不输出映射。每次解析最多 3 个并行边缘探测，多域名时可能更早耗尽时间预算。

「每个域名的 IP 数量」默认 1，可选 2 或 3。只列出通过复测的 IPv4，数量不足时按实际结果输出，首项为优选地址。多 IP 缓存满两分钟后重新比较。状态脚本的耗时对应首项。[Loon 对多地址的处理](https://nsloon.app/docs/DNS/hostmap/)取决于连接方式，不保证自动轮换或故障切换。

「提醒刷新订阅」默认关闭。一次后台批次最多发出一条通知。域名和地址不会出现在通知中。

## 自动测速与提醒

在 Loon 开启脚本总开关，再按需开启插件的「后台预测速」或「网络变化后预测速」。前者每 15 分钟检查一次，默认每 60 分钟全测。订阅解析完成全测后同样开始计时，复用缓存不延长周期。手动刷新仍可主动优选。

「提醒刷新订阅」默认关闭。后台成功缓存与上次输出不同的地址后可提醒，最多每个域名和来源组合每 30 分钟一次。通知不显示域名和 IP，受系统权限影响。收到提醒后只需刷新对应的独立订阅。插件不会刷新其他订阅，不能保证锁屏时精确定时。

<details>
<summary>旧版安装方式与更新记录</summary>

## v0.7.0 · 从插件主页添加订阅

[① 在 Loon 安装插件](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.0%2Floon%2FCF-IPSelect-Host.lpx)　 [② 添加优选订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.5.2%2Floon%2Ffeed.txt)

1. 打开 **CF-IPSelect Host**，填写节点服务器域名并保存。
2. 新用户点击插件详情的 **主页**，或在 iPhone 上点上方「② 添加优选订阅」。确认地址以 `/v0.5.2/loon/feed.txt` 结尾。这份文件只负责触发解析，插件版本为 v0.7.0。
3. 在这份独立订阅中选择解析器 **CF-IPSelect Host**，建议命名为「CFIS域名优选」，保存并刷新。请勿将解析器绑定到机场订阅。

**已有「CFIS域名优选」？** 跳过第 2 步。只保留一个 Host 插件，检查原订阅的解析器绑定后刷新即可。

若未跳转或出现空白页，复制 [插件地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.7.0/loon/CF-IPSelect-Host.lpx) 和 [独立订阅地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt) 分别导入。添加订阅无需 MCP、快捷指令或脚本总开关。后台预测速和订阅刷新仍各自独立。

## v0.6.4 · 后台故障复查

[安装插件](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.6.4/loon/CF-IPSelect-Host.lpx)，继续使用原有独立订阅或绑定 [v0.5.2 feed](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt)。仅保留一个 Host 插件。映射仍在订阅刷新时应用。

包含 v0.6.3 的网络缓存隔离。开启后台预测速且使用智能或性能模式时，Cron 每 15 分钟唤醒。距上次完整测速满 10 分钟但未到下次完整测速时，先验证 DNS，再直连探测待应用的优选地址。没有待应用结果时检查上次发布的地址。探测失败则排除该地址并提前比较其余候选。健康检查不会推迟完整测速。节能模式不额外探测。

这项检查仅反映 HTTP 边缘可达性，无法保证节点业务正常。iPhone 隔离测试采用模拟 DNS、时间和首选故障，真实请求备用地址。未验证长期锁屏调度。

## v0.6.3 · 网络缓存隔离

[安装插件](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.6.3/loon/CF-IPSelect-Host.lpx)，继续使用原有独立订阅或绑定 [v0.5.2 feed](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt)。仅保留一个 Host 插件。映射仍在订阅刷新时应用。

优选缓存按 Loon 提供的 ssid 标识分开，换网后不沿用上一网络的 80 毫秒优先权。写入结果前再次核对网络。只保存本地数字摘要，不保存网络名称。相同名称或无法识别的网络可能共用缓存，建议开启网络变化重测。已验证 iPhone 真实测速和模拟标识切换，未实测蜂窝切换。

## v0.6.2 · 优先选择响应稳定的 IP

[安装 Host 插件](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.6.2/loon/CF-IPSelect-Host.lpx) 后填写域名，沿用现有独立订阅或绑定 [v0.5.2 feed](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt)。仅保留一份 Host 插件。映射仍在订阅刷新时应用。

- 每个入选地址必须通过两次边缘 HTTP 探测，使用两次中较慢的响应时间排名。原地址在 80 毫秒容差内优先。只继续复测仍有机会胜出的候选。若达到脚本内部时限，使用已通过两次探测的最佳结果。
- 后台缓存满两分钟后，在复验时若比记录慢超过 80 毫秒，重新比较候选。旧缓存没有耗时数据时沿用可达性复验。
- [本地状态脚本](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.6.2/loon/status.js) 显示选中地址的响应时间。缓存命中时显示上次测量或单次复验值。此数值不代表下载带宽或实际代理连接延迟。

## v0.6.1 · Host 缓存复验预览

[安装插件](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.6.1/loon/CF-IPSelect-Host.lpx) 后填写域名，继续绑定原有独立 feed 或使用 [v0.5.2 feed](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt)。只保留一个 Host 插件。无需 MCP 或快捷指令即可在订阅刷新时优选。后台预测速不会主动刷新订阅。

- 后台结果满 2 分钟且仍在测速间隔内，应用前重新探测一次。失败后排除该地址并重新比较其余候选。全部失败时不输出 Host。
- 网络切换事件使旧任务失效后，旧回调不再发起下一次探测。候选池已满时不请求第三方源。
- 本地按域名和来源开关分别保留最近一次订阅解析、定时测速和网络切换测速结果。可在 Loon 脚本调试中运行 [status.js](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.6.1/loon/status.js)，参数填写域名。时间为 UTC。记录反映脚本执行，无法区分手动和自动刷新，也不代表系统已经加载映射。

iPhone 隔离验证使用模拟 DNS 和旧地址故障、真实备用地址探测。未验证长期后台更新周期。

## v0.6.0 · 定向刷新工具预览

继续使用下方 v0.5.2 插件和对应的独立订阅。可选的 [电脑端 Python 工具](tools/README.md) 通过 iPhone Loon MCP 仅刷新指定版本的 CF-IPSelect 订阅，可按间隔运行并检查 Host Map。无需打开脚本总开关即可在刷新时执行解析器。手机独立使用时，Cron 仍只负责预测速。

iPhone 实测已验证单次定向刷新及 Host Map 查询，尚未验证长期定时运行。仅在可信网络使用，MCP 使用明文 HTTP。请勿将令牌写入插件。

## v0.5.2 · Fake-IP 回退预览

安装 [Host 插件](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/CF-IPSelect-Host.lpx)，在插件中填写节点域名，将 [独立订阅](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.2/loon/feed.txt) 绑定到该解析器。已有旧版时只保留一个 Host 插件。请勿绑定机场订阅。

- **Fake-IP 回退**默认关闭。仅对可公开查询的域名开启。本地 IPv4 全部位于 198.18.0.0/15 时，插件会通过 Loon 原生 DoH 把域名发给 Cloudflare 查询一次。混合结果、普通内网地址和已有 Host 映射不会触发回退。
- 需要定时测速时，先开启 Loon 脚本总开关，再启用插件的后台预测速。每 15 分钟检查，默认间隔 60 分钟。总开关也会影响其他脚本。
- **应用时机**由独立订阅刷新决定。可手动刷新该订阅。Cron 只更新缓存，不会主动更新其他订阅。iPhone 短周期测试验证了定时测速和手动调用解析器读取缓存，尚未验证长时间后台运行。

## v0.5.0 · Host 与调度合并预览

[合并版插件](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.0/loon/CF-IPSelect-Host.lpx) 搭配 [独立订阅](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.5.0/loon/feed.txt)。不需要额外安装 Scheduler。插件名与旧版相同，请只使用一个版本，订阅中不要重复填写解析参数。

- 两个后台开关默认关闭。开启前检查 Loon 脚本总开关及其他脚本。Cron 每 15 分钟检查一次，距上次成功后台测量达到所选间隔才重新测量。默认 60 分钟。网络变化触发时等待 8 秒再测。
- **测量不等于应用**。后台仅缓存结果。配套订阅刷新后，解析器检查域名和地址，再使用一次新结果。没有合格缓存时仍在刷新时测速。仅修改测速间隔不会改变订阅更新时间，失败的订阅下载也无法应用新结果。
- 复用下文 v0.4 的边缘探测方法和限制。当前仅完成模拟测试，未验证 iPhone 是否允许 Parser 插件同时运行 Cron 和网络事件。稳定使用请继续选择下方 v0.4.0 方案。
## v0.4.0 · 本地节点域名映射（实验）

已有本地节点且服务器地址为 Cloudflare 域名时，可单独使用 [CF-IPSelect Host](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.4.0/loon/CF-IPSelect-Host.lpx)。不需要更改原节点、SNI、策略组或打开脚本总开关。

1. 安装上述解析器，新增独立节点订阅 [feed.txt](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.4.0/loon/feed.txt)，仅在这份订阅选择 CF-IPSelect Host。不要绑定实际机场订阅。
2. 填写节点服务器域名。默认仅用 DNS，开启第三方开关后会直连 DustinWin BestCF。节能、智能、性能分别最多比较 3、6、9 个地址。
3. 刷新该订阅并检查 DNS 的 Host Map 和原节点连通性。在 Loon 的订阅更新设置管理周期。只在订阅解析时执行，不保证固定间隔，下载失败可能留下旧映射。
4. **恢复普通 DNS 请移除该订阅**。仅关闭插件可能留下映射。该映射影响同域名的所有连接，请避免与已有 Host 规则冲突。

探测只向 CF 网段内的 IPv4 直连发送不带目标域名、凭据和 Cookie 的 HTTP 请求。以带 CF-Ray 的 200 或 403 响应时间初筛，再复测一次。明文响应可被网络干预，不能证明 TLS、业务可用性或带宽。原节点必须保持证书验证。来源和探测目标可以看到出口 IP。上一地址在 80ms 容差内时优先复用。检测到未知映射、原始 DNS 证据超过 24 小时或无合格响应时，解析器不输出映射，可再次刷新获取新 DNS。

Loon 不接受仅含 Host 的节点订阅，故存在一个标明备用、指向 127.0.0.1 端口 1 的无凭据占位项。请勿选用，并确认宽泛的过滤器未将其纳入策略组。

</details>

## 订阅节点扩展方案（独立可选）


把一个 Cloudflare WS + TLS 订阅节点扩展为多个 IPv4 候选，保留原节点，按手机当前网络质量选择入口。只影响选择了对应策略组的流量。无需路由器、MCP 或自建服务器。

**v0.3.1 预览版** · [安装解析器](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.3.1/loon/CF-IPSelect.lpx) · [可选智能调度](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.3.0/loon/CF-IPSelect-Scheduler.lpx) · [版本说明](CHANGELOG.md)

## 使用前

在新版 Loon 中使用原生纯文本订阅，每行一个节点。目标域名只对应一个节点，端口 443，WS + TLS，host、tls-name 和服务器域名三者相同，保持证书校验。支持 VMess、VLESS（显式 over-tls=true）和 Trojan。真机验证用的是虚构 VMess 节点。不支持固定 IP、手填节点、Base64、分享链接、配置章节和串联其他解析器。

```ini
Demo = vmess,node.example.com,443,aes-128-gcm,"00000000-0000-4000-8000-000000000001",transport=ws,path=/ws,host=node.example.com,over-tls=true,tls-name=node.example.com,skip-cert-verify=false
```

## 安装和升级

1. 备份配置，先在测试配置中试用。解析器有权读取整个订阅，建议先审阅 [parser.js](loon/parser.js)。在插件页添加上面的解析器原始链接。旧版本使用固定版本地址，升级时请改用新版链接，重新绑定并检查来源开关。不要同时启用两个同名版本。
2. 在节点订阅中启用解析器，选择 CF-IPSelect，填服务器域名（不要带协议、端口或路径）。将订阅命名为 CFISFeed，或把下面示例中的 CFISFeed 换成实际名称。
3. 选择模式，按需打开「使用第三方优选 IP」，保存并刷新订阅。确认列表中有原节点和 CFIS- 开头的候选。只有原节点时检查 DNS、订阅格式和证书设置，稍后再刷新。不要关闭证书验证。
4. 从下面两种方式中选一种，将示例的过滤器和策略组分别合并到现有同名章节。先添加过滤器，再添加组。先实测候选可用，再把业务分流指向该组。其他宽泛的过滤规则也可能包含新增节点，请一并检查。

### A · 原生测速

使用 [groups.conf](loon/groups.conf) 的 CFISAuto。Loon URL-Test 默认每 900 秒比较全部候选，切换容差 80 毫秒。无需安装调度插件。

### B · 智能复验

使用 [smart.conf](loon/smart.conf) 的 CFISSmart 手动组，安装上面的独立调度插件。仅将同一域名的 CFIS 候选放入这个专用组。请先检查其他脚本，再决定是否打开 Loon 脚本总开关。总开关关闭时定时检查不工作。

- 每 15 分钟检查一次。网络变化是独立开关，触发后等待 10 秒重新比较，默认容差 80 毫秒。实际触发受隧道运行和 iOS 调度影响。
- 首次、候选集合变化或距上次成功全测满 24 小时后，在下一轮比较全部候选。其余轮次先测当前节点，成功且耗时不超过 1500 毫秒就复用。复验失败才扩展比较，并发最多 3，单请求 4 秒，切换前复测。全部失败、候选变化或发现手动选择被改动时不主动切换。每份订阅最多生成 12 个候选。脚本只切换 CFISSmart，不更新订阅或改写全局 Host。
- 两种方式均通过候选节点请求 Google generate_204，测量整条代理链路的请求时间。智能脚本要求 HTTPS 204，禁用重定向及 Cookie。不要在同一组候选上同时运行两种方式。未验证真实账号连通、切换时的长连接连续性或所有后台状态。

## 来源与更新

| 解析预设 | 候选上限 | 候选轮换 | 来源缓存 |
| --- | ---: | ---: | ---: |
| 节能 | 4 | 6 小时 | 12 小时 |
| 智能 | 8 | 3 小时 | 6 小时 |
| 性能 | 12 | 1 小时 | 3 小时 |

**订阅刷新才执行 Parser**。表中的时间是轮换窗口和缓存有效期，不能强制 Loon 按时刷新订阅。请在 Loon 配置订阅更新，或手动刷新。优选模式不改变每 15 分钟检查一次的节奏。

- 先检查 A 记录全部属于内置的 [Cloudflare IPv4 网段](https://www.cloudflare.com/ips-v4)。DNS 失败重试一次，仍失败或存在非 CF 地址则返回原订阅。始终保留原节点，候选组为空时需要手动切回。
- **使用第三方优选 IP** 默认关闭，仅使用节点域名 DNS 返回的地址，不读取第三方缓存。开启后，节能模式合并 DustinWin 综合和 IPDB，智能、性能模式额外使用 LancelotRar 和 svip-s。按来源轮流取地址并去重，数量为上限。关闭后刷新订阅即可移除之前生成的第三方候选。
- 节能、智能、性能分别并发请求 2、3、4 个来源，单源超时分别为 2、2.5、3 秒。解析器尽量在 7.2 秒内使用已有结果。只解析不超过 65536 字符响应的前 512 行，每源最多缓存 64 个有效地址。请求失败可使用默认最多 72 小时内的旧缓存。不要将缓存候选当作已验证结果。
- 仅直连固定 HTTPS 来源，不发送订阅、节点密码或目标域名。来源可见设备出口 IP，DNS 解析器可见域名。候选副本包含凭据，勿公开导出。只用于有权访问的服务。

## 回退和测试

先切回原节点，关闭调度插件，移除业务引用、测试组与过滤器。关闭订阅解析器并刷新，再移除插件。两个插件均不写入全局 Host。

运行 `node --test tests/*.test.js`。参考 [Loon 订阅](https://nsloon.app/docs/Node/subscription/) 和 [脚本规则](https://nsloon.app/docs/Script/script_v2/)。独立社区项目，与 Cloudflare 和 Loon 无隶属关系。

Copyright 2026 hello-yunshu. [GNU AGPL 第三版](LICENSE)（AGPL-3.0-only）。
