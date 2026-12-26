# CF-IPSelect

在 iPhone 上为一个 Cloudflare 节点生成多个 IPv4 候选，由 Loon 的 URL-Test 在当前网络下定期比较请求延迟。原节点保留，可随时切回。无需连接 OpenWrt、MCP 或自建测速服务。

**v0.1.0 实验版 · Loon Parser**　需要一次性绑定节点订阅和策略组。只有选用该策略组的流量才会使用优选结果。插件不写全局 Host，不接管其他订阅，也不强制中断连接。更新订阅对已有连接的影响尚未验证。

## 先检查节点

使用支持 Parser 插件和脚本 DNS 查询的新版 Loon。订阅必须为 Loon 原生纯文本节点列表，目标域名只对应一个节点。暂不支持本地手填节点、固定 IP、Base64、分享链接、带配置章节的订阅或串联其他解析器。

支持范围为 443 端口、WS + TLS，显式填写相同的服务器域名、host 和 tls-name，保持证书校验。VMess 和 VLESS 需 over-tls=true。Trojan 按内置 TLS 处理。首版真机只验证了 VMess 解析。示意格式如下，账号为虚构值。

```ini
Demo = vmess,node.example.com,443,aes-128-gcm,"00000000-0000-4000-8000-000000000001",transport=ws,path=/ws,host=node.example.com,over-tls=true,tls-name=node.example.com,skip-cert-verify=false
```

## 在 Loon 中使用

1. 备份配置，先在测试配置中操作。在插件页面添加 [CF-IPSelect.lpx](https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/v0.1.0/loon/CF-IPSelect.lpx) 并启用。解析器能接触整个订阅，请先审阅[固定版本脚本](loon/parser.js)。
2. 将待测订阅命名为 `CFISFeed`，在该订阅启用解析器并选择 CF-IPSelect。填写实际服务器域名，不带协议、端口和路径。默认只使用该域名解析出的 IPv4。保存并手动刷新一次。
3. 检查原节点仍在，确认出现 `CFIS-域名-IP`。未出现时先继续使用原节点，检查 DNS 与节点格式，切勿关闭 TLS 校验。
4. 按 [groups.conf](loon/groups.conf) 将两条配置分别合并到现有同名章节，先添加过滤器，再添加策略组。如果使用其他订阅名，请相应修改 CFISFeed。保留原有规则。
5. 在业务分流策略中选用 CFISAuto，检查连接详情中的候选名称和实际目标 IP。默认每 900 秒由 Loon 通过候选节点请求 Google 的 generate_204，切换容差 80 毫秒。可以改为自己的轻量 HTTPS 地址。比较的是整条链路的请求延迟，不代表下载带宽。

**回退**　先切回原节点，移除对 CFISAuto 的引用，再移除该组及 CFISPool。关闭订阅解析器并刷新，最后删除插件。候选为空时不会自动回到原节点。已有宽泛的节点过滤器也可能选中新增候选，请检查其范围。

## 候选与隐私

- 域名 A 记录必须全部落在内置的 [Cloudflare IPv4 网段](https://www.cloudflare.com/ips-v4)。DNS 失败、匹配不唯一或遇到不支持的配置时返回原文。保留端口、认证、Path、Host 和 TLS 名称，只为候选改变名称及连接地址。
- 最多生成 2、4、6 或 8 个候选。DNS 优先填充。可选 [DustinWin/BestCF](https://github.com/DustinWin/BestCF) 综合、移动、联通、电信列表，仅有余量时获取。拒绝重定向、不可信证书和非官方网段。超过 65536 个字符的响应不解析，最多处理前 512 行。网络错误保留 DNS 候选。
- 插件不上传订阅、域名或凭据给候选源。DNS 解析器会看到域名。启用附加源时直接请求 GitHub Raw，服务可看到出口 IP。生成的副本包含相同凭据，切勿公开导出的节点。仅使用有权访问且允许更换入口的服务。
- 订阅刷新更新候选，URL-Test 更新选择。首版未引入历史评分、自动回写 Host 或后台全量扫描。

## 验证与贡献

运行 `node --test tests/parser.test.js`，无需安装依赖。测试覆盖凭据与 TLS 参数保留、重复输入、DNS 范围、第三方来源及失败降级。

真机使用 [虚构订阅](tests/cloud) 检查解析，首次保存只出现原节点，刷新后返回原节点及两个候选。过滤器创建成功，策略组通过语法校验。未使用真实账号验证代理连通、切换效果和长连接。第三方源格式已做离线测试，手机端未确认新增第三方地址。

参考 [Loon 订阅](https://nsloon.app/docs/Node/subscription/) 和 [策略组](https://nsloon.app/docs/Policy/policygroup/)。独立社区项目，与 Cloudflare 和 Loon 无隶属关系。

## 许可证

Copyright 2026 hello-yunshu. 本项目仅按 [GNU AGPL 第三版](LICENSE)（AGPL-3.0-only）授权，不附带任何担保。修改版通过网络与用户交互时，请遵循第 13 条的对应源码提供要求。上游项目及数据各自适用原有条款。
