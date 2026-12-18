# 署名与来源 / NOTICE

本项目是在 MIT 开源项目 **dsh-connect-marvis**（Copyright (c) 2026 lehuaner）的基础上整合而成，并保留了其完整许可证（见 `LICENSE`）。

- **LLM provider 核心**（`index.js` 的 provider 部分、`src/adapter.js`、`src/credentials.js`、`src/fingerprint.js`、`src/protocol.js`、`src/stream.js`、`src/messages.js`、`src/models.js`）：来自 [lehuaner/dsh-connect-marvis](https://github.com/lehuaner/dsh-connect-marvis)，MIT 许可，Copyright (c) 2026 lehuaner。
- **网络修复工具**（`src/fixer-tool.js`、`fixer-scripts/*`）：本项目新增，MIT 许可。其中 Antigravity 区域补丁字节签名改编自 [open-antigravity-patcher](https://github.com/AvenCores/open-antigravity-patcher)（GPL-3.0）/[eligibility-antigravity-patcher](https://github.com/QNIX-Dev/eligibility-antigravity-patcher)（MIT），仅引用签名常量与算法思路。

原 MIT 许可要求：版权声明与许可声明须随软件副本保留。本项目完整保留 `LICENSE` 与本 `NOTICE.md`，符合该要求。

`native/` 目录下的 `beacon_napi.node`、`qimei.dll`、`beacon_sdk.dll`、`beacon_wrapper.dll` 是腾讯 Marvis 客户端自带资产，**不属于本项目**，本仓库不附带（打包时通过 `.npmignore`/`files` 排除）；插件运行时会从用户本机已安装的 Marvis 客户端目录自动定位它们。
