## v1.0.0 · 首个正式版

支持最多 3 个域名，每个域名保留 1～3 个通过复测的 Cloudflare IPv4 地址。支持切换网络后重测、定时预测速、故障复查和最近 20 次解析记录。

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv1.0.0%2Floon%2FCF-IPSelect-Host.lpx)，填写节点服务器域名并保存，多个域名用空格分隔。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。

**已有独立订阅** 可直接跳过第 1 步。升级后只保留一个 Host 插件，检查绑定并刷新。新版兼容旧版 `cfis` 文件。

「使用第三方 IP」和「切换网络后重测」默认开启。候选不足时直连 GitHub 下载 DustinWin BestCF 列表。定时预测速、Fake-IP 回退和通知默认关闭。

后台任务需要 Loon 脚本总开关。Host 在独立订阅刷新时应用，后台测速不会主动刷新订阅。Loon 自动刷新周期和长期锁屏调度仍待观察。

[安装指南](https://github.com/hello-yunshu/cf-ipselect#readme) · [固定版插件](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v1.0.0/loon/CF-IPSelect-Host.lpx) · [状态脚本](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v1.0.0/loon/status.js)

## v0.8.6 · 默认开启第三方 IP 和换网重测

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.8.6%2Floon%2FCF-IPSelect-Host.lpx)，填写节点服务器域名并保存，多个域名用空格分隔。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。

## 插件更新与默认设置

[安装跟随主分支的版本](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fmain%2Floon%2FCF-IPSelect-Host.lpx) · [复制长期插件地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/main/loon/CF-IPSelect-Host.lpx)

固定版只更新同一版本的资源。长期地址在 Loon 更新插件时读取主分支，可能包含尚未发布的改动。只选一种安装方式。更换地址前记下参数，保留独立订阅。刷新订阅只触发测速和映射，不能升级插件。插件不会主动检查或安装新版本，Loon 自动更新周期未确认。

v0.8.6 起「使用第三方 IP」和「切换网络后重测」默认开启。候选不足时直连 GitHub 下载 DustinWin BestCF 列表，请求不携带节点域名，来源可以看到出口 IP。换网重测需要 Loon 脚本总开关，开启后也会影响其他脚本。定时预测速、Fake-IP 回退和提醒仍默认关闭。升级时已有设置可能保留。

## v0.8.5 · 精简主页链接

[项目主页](https://github.com/hello-yunshu/cf-ipselect) · [作者 GitHub](https://github.com/hello-yunshu) · [X @yunyunyshu](https://x.com/yunyunyshu)

插件说明只显示作者账号。安装指南改用短链接文字。测速、缓存和解析历史功能保持不变。

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.8.5%2Floon%2FCF-IPSelect-Host.lpx)，填写节点服务器域名并保存，多个域名用空格分隔。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。

**已有独立订阅** 可直接跳过第 1 步。升级后只保留一个 Host 插件，检查绑定并刷新。新版兼容旧版 `cfis` 文件。

**导入页打不开？** 长按 [公共订阅](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.7.1/loon/feed.txt) 或 [插件文件](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.8.5/loon/CF-IPSelect-Host.lpx)，复制链接后粘贴到 Loon 对应的添加页面。

## v0.8.4 · 订阅解析历史

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.8.4%2Floon%2FCF-IPSelect-Host.lpx)，填写节点服务器域名并保存，多个域名用空格分隔。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。

## 查看最近 20 次订阅解析

在 Loon 脚本调试中运行 [status.js](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.8.4/loon/status.js)，参数填写一个已配置的域名。脚本只读取本机记录，不发送请求。每个域名最多保存 20 条，包含设备本地时间、相邻启动间隔（时:分:秒）、选中 IP、首项耗时和缓存复用情况。旧版只有最近一次记录，不能补齐历史。

手动刷新、自动刷新和预解析均可能触发解析器。后台定时测速和网络切换测速单独显示，不计入解析间隔。下载失败或解析器未运行时没有对应记录。观察自动更新时，请避免手动刷新和预览，间隔只能反映实际执行情况。

## v0.8.3 · 修复插件主页

「主页」改为 [GitHub 项目页](https://github.com/hello-yunshu/cf-ipselect)。安装指南保留订阅导入入口，并提供可复制的地址。已安装 v0.8.2 的用户需更换插件地址，原订阅可以继续使用。

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.8.3%2Floon%2FCF-IPSelect-Host.lpx)，填写节点服务器域名并保存，多个域名用空格分隔。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。

**已有独立订阅** 可直接跳过第 1 步。升级后只保留一个 Host 插件，检查绑定并刷新。新版兼容旧版 `cfis` 文件。

**点击导入后出现空白页？** 复制下方地址，分别粘贴到 Loon 的节点订阅和插件添加页。

公共订阅地址

```text
https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.7.1/loon/feed.txt
```

插件地址

```text
https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.8.3/loon/CF-IPSelect-Host.lpx
```

## v0.8.2 · 新图标与设置说明

**请先导入公共订阅，再安装插件。** 所有人共用同一个订阅地址。文件只含一个本机占位节点，个人域名和测速结果不会写入公共订阅。

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.8.2%2Floon%2FCF-IPSelect-Host.lpx)，填写节点服务器域名并保存，多个域名用空格分隔。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。


已有订阅无需重复添加。保留一个 Host 插件，检查绑定后刷新。通知仍默认关闭。

**云云朮** · [GitHub](https://github.com/hello-yunshu) · [X @yunyunyshu](https://x.com/yunyunyshu)

## v0.8.1 · 多域名和多 IP

**请先导入公共订阅，再安装插件。** 所有人共用同一个订阅地址。文件只含一个本机占位节点，个人域名和测速结果不会写入公共订阅。

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.8.1%2Floon%2FCF-IPSelect-Host.lpx)，填写节点服务器域名并保存，多个域名用空格分隔。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。

**已有独立订阅** 可直接跳过第 1 步。升级后只保留一个 Host 插件，检查绑定并刷新。新版兼容旧版 `cfis` 文件。

若未自动打开 Loon，可复制[公共订阅地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.7.1/loon/feed.txt)和[插件地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.8.1/loon/CF-IPSelect-Host.lpx)依次导入。先导入订阅需要使用 v0.7.1 的地址。

订阅刷新时应用 Host，后台预测速仅更新缓存。基础功能无需 MCP、快捷指令或脚本总开关。

## 多域名与多 IP

域名栏可填 `a.example.com b.example.com`，支持空格、逗号或分号，忽略重复项，最多取前 3 个有效域名。每个域名独立检查 DNS、测速和缓存，失败的域名不输出映射。每次解析最多 3 个并行边缘探测，多域名时可能更早耗尽时间预算。

「每个域名的 IP 数量」默认 1，可选 2 或 3。只列出通过复测的 IPv4，数量不足时按实际结果输出，首项为优选地址。多 IP 缓存满两分钟后重新比较。状态脚本的耗时对应首项。[Loon 对多地址的处理](https://nsloon.app/docs/DNS/hostmap/)取决于连接方式，不保证自动轮换或故障切换。

「提醒刷新订阅」默认关闭。一次后台批次最多发出一条通知。域名和地址不会出现在通知中。

## v0.8.0 · 测速调度与提醒

**请先导入公共订阅，再安装插件。** 所有人共用同一个订阅地址。文件只含一个本机占位节点，个人域名和测速结果不会写入公共订阅。

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.8.0%2Floon%2FCF-IPSelect-Host.lpx)，填写自己的节点服务器域名并保存。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。

**已有独立订阅** 可直接跳过第 1 步。升级后只保留一个 Host 插件，检查绑定并刷新。新版兼容旧版 `cfis` 文件。

若未自动打开 Loon，可复制[公共订阅地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.7.1/loon/feed.txt)和[插件地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.8.0/loon/CF-IPSelect-Host.lpx)依次导入。先导入订阅需要使用 v0.7.1 的地址。

订阅刷新时应用 Host，后台预测速仅更新缓存。基础功能无需 MCP、快捷指令或脚本总开关。

## 自动测速与提醒

在 Loon 开启脚本总开关，再按需开启插件的「后台预测速」或「网络变化后预测速」。前者每 15 分钟检查一次，默认每 60 分钟全测。订阅解析完成全测后同样开始计时，复用缓存不延长周期。手动刷新仍可主动优选。

「提醒刷新订阅」默认关闭。后台成功缓存与上次输出不同的地址后可提醒，最多每个域名和来源组合每 30 分钟一次。通知不显示域名和 IP，受系统权限影响。收到提醒后只需刷新对应的独立订阅。插件不会刷新其他订阅，不能保证锁屏时精确定时。

## 首次安装 · v0.7.1

**请先导入公共订阅，再安装插件。** 所有人共用同一个订阅地址。文件只含一个本机占位节点，个人域名和测速结果不会写入公共订阅。

1. [① 导入公共订阅](https://www.nsloon.com/openloon/import?nodelist=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2Ffeed.txt)，命名为「CFIS域名优选」。先用原生解析保存。占位节点不提供代理服务，请勿选作出口或加入自动选择组。
2. [② 安装 CF-IPSelect Host](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fhello-yunshu%2Fcf-ipselect%2Fv0.7.1%2Floon%2FCF-IPSelect-Host.lpx)，填写自己的节点服务器域名并保存。
3. 回到「CFIS域名优选」，将解析器设为 **CF-IPSelect Host**，保存并刷新。只在这份独立订阅上绑定，切勿绑定机场订阅。

**已有独立订阅** 可直接跳过第 1 步。升级后只保留一个 Host 插件，检查绑定并刷新。新版兼容旧版 `cfis` 文件。

若未自动打开 Loon，可复制[公共订阅地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.7.1/loon/feed.txt)和[插件地址](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.7.1/loon/CF-IPSelect-Host.lpx)依次导入。先导入订阅需要使用 v0.7.1 的地址。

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

# v0.5.2 · Fake-IP 回退预览

- 默认关闭。开启后，仅当本地 A 记录全部位于 198.18.0.0/15 且不是 Host Map 时，才用 Loon 原生 DoH 向 Cloudflare 查询一次域名。请仅对可公开查询的节点域名启用，勿用于内部服务。
- 回退仍要求返回的 IPv4 全部属于 Cloudflare 网段。内网地址、混合结果或回退失败均跳过优选。
- iPhone 使用模拟的首次 Fake-IP 响应和真实 DoH、HTTP 探测验证 Host 输出。未改动生产订阅。后台测速结果仍需刷新独立订阅才会应用。

# v0.5.1 · 预览

- 合并插件使用六段 Cron，每 15 分钟检查一次，后台预测速默认关闭。网络切换的 8 秒等待单独计入超时，旧网络的任务不能再覆盖新结果。
- iPhone 隔离测试将周期缩短至 15 秒，使用真实 DNS 和固定 DNS 分别验证定时测速。手动传入 feed 内容后，解析器读取缓存并生成 Host。未验证长期后台运行或自动刷新订阅。
- 增加 Fake-IP、内网和混合 DNS 回归测试。遇到这些结果时跳过本轮优选。

# v0.3.1 · 一个来源开关

解析器只显示域名、优选模式、使用第三方优选 IP。默认只用 DNS，移除随机抽样。旧来源选择不会自动授权第三方请求。更换解析器后请刷新订阅。调度器沿用 v0.3.0。

# v0.3.0 · 简化设置

- 统一使用一个版本。解析器保留域名、智能 / 节能 / 性能模式和来源多选。
- 旧自定义模式回到智能预设。候选数、轮换、缓存、超时与并发由预设决定。
- 可选调度器仅保留每 15 分钟检查、网络切换后重测两个开关。自动复验，24 小时全测，切换容差 80 毫秒。
- 旧版链接不会自动升级。使用新版地址重新绑定订阅，避免同时运行新旧调度器。

# v0.2.0 · 预览

- 新增来源独立开关、候选预设、轮换与缓存时限，以及可选 CFISSmart 调度脚本。
- 仍可沿用 v0.1 的 CFISAuto 原生测速方案。
- iPhone 测试使用独立测试组和虚构订阅，已观察到 1 个原节点及 6 个候选。一次刷新只返回原节点，随后恢复，已加入 DNS 有限重试。
- 两个来源的合并、命中缓存、节点选择、复用和全失败保留使用可控模拟响应，未使用真实订阅凭据。真实 DustinWin 源在本轮测试中未确认返回可用数据。定时触发与网络变化取决于 Loon 权限和后台状态。
