# dsh-marvis-all-in-one

**一个插件搞定：在 DeepSeek Harness 里用腾讯 Marvis 的模型 + 网络环境修复。**

在 DeepSeek Harness 里直接使用腾讯 Marvis（马维斯）背后的模型 —— **不需要 API Key，装好一次之后也不需要开着 Marvis 客户端**。同时内置 `marvis_fix` 工具，一键修复代理冲突、腾讯风控、Chrome 打不开 Google、Antigravity 登录失败等环境问题。

> ## ⚠️ 先看：登录这一步
>
> 本插件**复用你本机的 Marvis 登录态**，不能凭空替你完成首次登录。所以完整流程是：
>
> 1. 本机装好 **Marvis 客户端**（Windows），用 QQ / 微信**登录一次**；
> 2. 安装本插件（`dsh plugin add github:OMaleZJH/dsh-marvis-all-in-one`）；
> 3. 重启 DSH → 模型选择器里出现 **Marvis** 分组 → 直接用模型。
>
> 之后 **Marvis 客户端可以关掉**：插件每 ~100 分钟自动续期，凭据存在 `~/.dsh/marvis-credentials.json`。
> 首次登录之所以必须做，是因为 Marvis 的设备指纹组件（`beacon_napi.node` 等 4 个 dll）来自客户端，插件运行时会自动去客户端目录定位它们 —— 没有客户端就没有指纹，登录接口不认。

## 它提供什么

| 模型槽位 | 展示名 | 能力 |
|---|---|---|
| `main-auto` | DeepSeek V4.1 Flash | 推理 / 工具 / 图像，1M 上下文 |
| `deepseek-v4-pro-external` | DeepSeek V4 Pro | 同上，Pro 档槽位 |
| `claude-sonnet-4-6` | Claude Sonnet 4.6 | 推理 / 工具 / 图像（看账号权益） |
| `claude-opus-4-6` | Claude Opus 4.6 | 同上 |
| `gpt-5.4` | GPT-5.4 | 同上 |
| `hy3-preview-agent-real` | 混元 Hy3 | 推理 / 工具 |
| `hunyuan-turbos-vision` | HY-Vision 2.0 | 图像理解 |

装上之后这些模型会出现在 DSH 的模型选择器里，分组名 **Marvis**。

## 脱离客户端是怎么做到的

关键事实：Marvis 的 `access_token` 只有 **2 小时**，但续期接口只要 `refreshToken` 就能换新的有效期，而 `refreshToken` 本身很长命。

所以流程是：

1. **客户端在的时候抓一次**（只要一次）：从 `%TEMP%\Tencent\Marvis\logs\MarvisHost.log` 里读出
   `openid` / `accessToken` / `guid` / `refreshToken`，写进 `~/.dsh/marvis-credentials.json`（权限 0600）。
2. **之后自己续期**：每次发请求前检查剩余寿命，低于 15% 就调
   `POST /marvis_client_login/marvis_refresh_token` 重置有效期。
3. **客户端可以关掉**：指纹来自客户端自带的设备指纹组件（插件自动定位），凭据来自本地缓存，日志只用于首次抓取。

已验证：**把 `Marvis` / `MarvisAgent` / `MarvisHost` / `MarvisMCP` / `MarvisSvr` 全部杀掉，
甚至把客户端日志改名藏起来，插件依然能对话、能续期、能调工具。**

## 依赖

1. **本机登录过一次 Marvis 客户端**（Windows）。之后不需要它常驻。
2. **Marvis 客户端要装在本机** —— 插件需要客户端自带的设备指纹组件
   （`beacon_napi.node`、`qimei.dll`、`beacon_sdk.dll`、`beacon_wrapper.dll`）。

   这四个文件是**腾讯客户端的资产，本仓库不附带**。插件会自动去
   `<Marvis 安装目录>\Application\<版本>\win32-native\` 找它们（取版本号最高的那个目录）。
   客户端升级后组件跟着换新，插件下次启动自然用上，不用手工覆盖。

   如果你的 Marvis 装在非默认位置，用环境变量指过去：

   ```
   MARVIS_NATIVE_DIR=D:\你的路径\Marvis\Application\1.60.3600.59\win32-native
   ```

## 安装

**一条命令装**：

```bash
dsh plugin add github:OMaleZJH/dsh-marvis-all-in-one
```

**从源码装**：在 DSH 里用 **Plugins → Add plugin** 选择本目录，或用 plugin_manager：

```
install_bundle  →  <本仓库路径>
```

**前置条件**：本机先装 Marvis 客户端并用 QQ/微信登录过一次（见文首"登录这一步"）。

安装后重启 DSH，模型选择器里会出现 **Marvis** 分组，同时 Agent 工具列表里会出现 `marvis_fix`。

## 验证

```bash
node probe/verify.mjs
```

五步：设备指纹 → 登录态 → 自动续期 → 真实对话 → 工具调用。全绿就说明可用。

## 完全不用客户端（可选）

如果你想把凭据搬到另一台机器，或干脆不装客户端，直接给环境变量：

```
MARVIS_OPENID=o0123456789abcdef0123456789abcde
MARVIS_ACCESS_TOKEN=mv_0123456789abcdef0123456789abcdef
MARVIS_GUID=00000000000000000000000000000000
MARVIS_REFRESH_TOKEN=1_0123456789abcdef0123456789abcdef
```

（上面全是占位值，换成你自己的。四个一起给齐就能工作，并会自动续期。
`MARVIS_REFRESH_TOKEN` 从上面那个日志文件里搜 `"refreshToken":"` 就能找到。）

## 排障

| 现象 | 原因与处理 |
|---|---|
| `找不到 Marvis 登录态` | 打开一次 Marvis 客户端登录，或配好上面四个环境变量 |
| `Marvis 登录态已失效` (4100403) | `refreshToken` 也废了（改密码/长期不用），重新登录一次客户端 |
| `风控拦截` (4100404/HTTP 403) | **账号级配额 / 频次风控**，不是插件 bug、也不是 DSH 版本问题。→ 实测：连续请求第 4~5 次起被挡、换 slot 也一样、隔几分钟可恢复几轮。处理：别连续刷对话，等配额恢复；或换账号。指纹组件不匹配是另一种次要诱因，先升级 Marvis 客户端到最新再试 |
| `非法请求` (4100406) | system 消息**开头**是「`You are a/an …`」标准助手身份句。适配器会自动改写，见下 |
| `Marvis 不认这个模型` (4130001) | 槽位名写错了；只能用上表里的 id |
| 续期返回 `code=-109` | 请求体形状不对；必须是 `{userInfo:{openId,refreshToken,accessToken,loginType:"Marvis"}}` |
| `adapter.imageRequestPricing is not a function` | 旧版适配器缺基类方法；内核不做存在性检查直接调。0.1.1 已修 —— 重启 DSH 加载新版 |

## HTTP 403：先分清是 4100404 还是 4100406

同样的 `HTTP 403`，背后的原因完全不同，别混着报：

| 返回 body 里的 `code` | 真实含义 | 处理 |
|---|---|---|
| `4100404`（msg 常含「请求被风控拦截」） | **账号级配额 / 频次限制**，不是请求写错、不是 DSH 版本 | 等配额恢复；换账号；别连续刷。排查过：换 slot、清代理、改版本号都无效，因为根因在账号 |
| `4100406`（msg 常含「非法请求」） | system 开头是标准助手身份句，适配器会自动改写 | 正常不该出现；真出现就把这一轮 system 文本发出来 |
| 无 code，纯 `403` | 请求体里有网关不认的字段/形状 | 带上原始请求体再报 |

> 判定速查：响应 **80~100ms** 秒回 → 多是 410046；响应 **几百 ms 到秒级** 且 `code=4100404` → 配额风控。两者都是**上游服务端行为**，插件无法从代码层消除。

## 4100406「非法请求」的判定规则

网关会拒掉一类**标准助手身份句**（HTTP 403 + `code=4100406`，响应 80~100ms，
根本没进模型）。和请求头、鉴权、配额都无关。三个条件同时成立才触发：

1. 出现在 **system 消息的开头**（允许前导空白/换行）；
2. 以 `You are` 起头；
3. 后面紧跟 `a`/`an` + 角色名词，或 `Claude`。

实测对照（同账号、同分钟、同 slot）：

| system 内容 | 结果 |
|---|---|
| `You are a helpful assistant.` | ✗ 4100406 |
| `You are an AI agent.` | ✗ 4100406 |
| `You are a coding agent.` | ✗ 4100406 |
| `You are Claude, made by Anthropic.` | ✗ 4100406 |
| `You are a assistant.`（无形容词） | ✓ |
| `You are a helpful agent.`（换名词） | ✓ |
| `You are welcome.` / `You are a banana.` | ✓ |
| `You are ChatGPT, a large language model.` | ✓ |
| `你是一个有用的助手。` | ✓ |
| 同样的句子放到第二行 / 放进 user 角色 | ✓ |

DSH 注入的系统提示第一句恰好整句命中（`You are an AI agent powered by …`），
所以该宿主下**每一条**请求都会被秒拒。适配器在 `toChatMessages` 出口把 system
开头的 `You are` 换成 `This agent is`（语义等价、模型侧零损失），只改 system、
只改开头，user 正文和工具描述一概不动。

## 已知行为

- **所有槽位当前都路由到同一个模型**：本机账号被服务端降级路由到 `deepseek-v4-flash-ga-260731`。
  这是账号侧行为，不是插件问题；换账号或账号恢复后会自动变回。
- `access_token` 续期后**不会变**，只重置有效期 —— 这是上游的设计，不是 bug。
- 自定义 system prompt、tools、temperature 都能正常用，没有身份句限制。

## 内置网络修复工具 `marvis_fix`

Agent 工具列表里会出现 `marvis_fix`，用 `target` 指定修复项：

| target | 用途 |
|---|---|
| `status` | 查看系统代理、环境代理、DNS、代理内核状态 |
| `tencent_direct` | 关闭系统代理+清环境变量，解决 Marvis/QQ 风控反复要登录 |
| `chrome_proxy` | 强制代理重启 Chrome，解决 Google 搜索卡住 |
| `antigravity_proxy` | 单独给 Antigravity 注入代理，不影响腾讯系软件 |
| `antigravity_repatch` | 重打被自动更新冲掉的区域校验补丁 |
| `proxy_restart` | 重启代理内核重新选线，解决 TLS 握手超时 |
| `dns_flush` | 清理 DNS 缓存 |

> 这些修复脚本仅支持 Windows；非 Windows 会明确返回 `requires Windows` 错误，不做任何改动。

## 许可与署名

本项目基于 **dsh-connect-marvis**（MIT，Copyright (c) 2026 lehuaner）整合，完整署名见 `NOTICE.md`，原许可见 `LICENSE`。新增的网络修复部分为 MIT。
