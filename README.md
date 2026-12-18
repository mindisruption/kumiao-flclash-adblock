# CIBN 酷喵（优酷 TV）FlClash 去广告 & 彻底反 PCDN 方案

[![Version](https://img.shields.io/badge/Version-v2.0.0-blue.svg)](./kumiao-adblock.js)
[![Core](https://img.shields.io/badge/Core-FlClash%20%7C%20Mihomo-blueviolet.svg)](#一快速上手flclash-覆写脚本)
[![Platform](https://img.shields.io/badge/Platform-Android%20TV%20%7C%20Android%209%2B%20Box-orange.svg)](#方案架构按系统版本自动适配)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

专为 **通用安卓电视 / 电视盒子（含 Android 9 及以下运营商魔改老盒子）** 打造的 **CIBN 酷喵（`com.cibn.tv`）去广告、反 PCDN 偷跑上传、防定位窃取与 100% 国内直连**完整解决方案。

经真机实测（酷喵 v14.2.1.1，移动宽带 IPv4 + IPv6 双栈环境，持续抓包 + 内核 `/proc/net/xt_qtaguid/stats` 校验）：
- 酷喵在播放期间会通过内部 `cached_miner_info`（`enable_edge=1`）持续向 IPv4 与 IPv6 PCDN 节点发起高频探测（约 30+ 包/秒）。
- 启用本方案后，**PCDN 外发流量严格降至 0 字节**，大屏广告/第三方监测与 STUN 打洞全面拦截，所有视频流 100% 走国内 CDN `DIRECT`（不消耗一丁点海外代理流量），且不影响正常 4K 播放与账号登录。

---

## 方案架构（按系统版本自动适配）

| 你的设备环境 | 需要部署的组件 | 效果说明 |
| :--- | :--- | :--- |
| **Android 10 及以上电视 / 盒子（免 Root）** | 仅需导入 [`kumiao-adblock.js`](./kumiao-adblock.js) | FlClash 原生支持 `PROCESS-NAME`，**单脚本直接封杀全部非 80/443/53 PCDN 高端口** + 拦截广告/STUN/HTTPDNS + 视频流 100% 国内直连 |
| **Android 9 及以下老盒子（如魔改机顶盒，已 Root）** | [`kumiao-adblock.js`](./kumiao-adblock.js) + [`scripts/cibn_pcdn_block.sh`](./scripts/cibn_pcdn_block.sh) | Android 9 缺少 `getConnectionOwnerUid` API，非 Root 的 FlClash 无法识别进程名；通过 **FlClash 域名层拦截/直连 + 内核 `iptables/ip6tables` UID 级双栈封杀**，同样实现 **0 字节 PCDN 外泄** |

> 为什么单独针对 Android 9 做双层防护？  
> 在 Android 9（API 28）上，FlClash / Mihomo 无法通过系统 API 获取包名（`PROCESS-NAME` 恒为空），仅靠代理软件的 `PROCESS-NAME,com.cibn.tv` 规则会完全漏放 PCDN UDP 高端口流量；同时如果盒子拥有运营商公网 IPv6，酷喵的 `xcdn` 模块还会尝试绕过仅接管 IPv4 的 TUN 通道直接通过 IPv6 跑 PCDN。本方案的内核脚本同时锁死 IPv4 与 IPv6，彻底堵住这条后门。

---

## 一、快速上手（FlClash 覆写脚本）

### 脚本直链

**GitHub Raw：**

```text
https://raw.githubusercontent.com/mindisruption/kumiao-flclash-adblock/main/kumiao-adblock.js
```

**国内加速镜像（jsDelivr）：**

```text
https://cdn.jsdelivr.net/gh/mindisruption/kumiao-flclash-adblock@main/kumiao-adblock.js
```

### 在 FlClash 中导入配置

1. 打开 **FlClash**，先导入并启用你自己的订阅配置（Profile）。
2. 进入 **脚本 / 覆写（Scripts / Override）** 页面：
   - **方式 A（推荐，本地导入）**：下载 [`kumiao-adblock.js`](./kumiao-adblock.js) 传到电视/盒子的 `Download` 目录，在 FlClash 中导入该脚本并关联到当前订阅。
   - **方式 B（手动粘贴）**：新建覆写脚本，复制 [`kumiao-adblock.js`](./kumiao-adblock.js) 全部内容粘贴保存并启用。
3. 在 FlClash 设置中确保已开启 **TUN 模式**。
4. **重启 FlClash 代理节点**，再打开酷喵即可生效。

> **客户端兼容性**：基于标准 Mihomo（Clash.Meta）JavaScript Override 规范，除 **FlClash** 外，同样适用于 **Clash Verge Rev**、**Mihomo Party / Clash Party** 等客户端，无侵入保留你原有的所有代理节点、策略组与 DNS 配置。

---

## 二、进阶加固（Android 9 及以下已 Root 盒子必做）

如果你使用的是 Android 9 或更早版本的电视盒子，建议额外执行以下三步，彻底封死 IPv4 / IPv6 PCDN 偷跑与定位窃取：

### 1. 部署内核级 IPv4 + IPv6 防 PCDN 脚本

通过 ADB 连接盒子（假设已开启 root adb）：

```bash
# 1) 推送防火墙脚本
adb push scripts/cibn_pcdn_block.sh /data/local/tmp/cibn_pcdn_block.sh

# 2) 安装到 /system/bin 并赋权执行（不同机型挂载命令可能为 mount -o rw,remount /system 或 /）
adb shell "mount -o rw,remount /system 2>/dev/null || mount -o rw,remount /"
adb shell "cp /data/local/tmp/cibn_pcdn_block.sh /system/bin/cibn_pcdn_block.sh && chmod 0755 /system/bin/cibn_pcdn_block.sh && rm -f /data/local/tmp/cibn_pcdn_block.sh"

# 3) 立即生效
adb shell "/system/bin/cibn_pcdn_block.sh"
```

**开机自启持久化（可选）**：
- 若有 **Magisk / KernelSU**：直接把 `cibn_pcdn_block.sh` 放到 `/data/adb/service.d/` 并赋予 `0755` 权限即可。
- 若为 **传统无 Magisk 的 Root 机顶盒**：可在 `/vendor/etc/init/hw/init.*.rc` 的 `on property:sys.boot_completed=1` 段落中添加：
  ```rc
  exec - root root -- /system/bin/sh /system/bin/cibn_pcdn_block.sh
  ```

### 2. 禁止酷喵偷偷获取定位权限

实测酷喵每次启动与播放过程中都会频繁试探读取粗略定位（`COARSE_LOCATION`），可通过 `appops` 直接静默拒绝（不弹窗、不闪退）：

```bash
adb shell "appops set com.cibn.tv COARSE_LOCATION ignore"
adb shell "appops set com.cibn.tv MOCK_LOCATION ignore"
# 若电视盒子本身无需定位服务，可全局关闭定位
adb shell "settings put secure location_mode 0"
```

### 3. 清理旧缓存，在规则下全新启动（推荐）

在首次应用规则前，酷喵可能已缓存了 PCDN 矿机节点配置（`cached_miner_info`）与旧的 HTTPDNS 路由表，可只清缓存不丢登录态：

```bash
adb shell "am force-stop com.cibn.tv && rm -rf /data/data/com.cibn.tv/files/xcdn/* /sdcard/Android/data/com.cibn.tv/cache/xcdn-file/* /data/data/com.cibn.tv/files/awcn_strategy/*"
```

---

## 三、规则模块说明

| 模块 | 规则覆盖内容 | 作用说明 |
| :--- | :--- | :--- |
| **1. 高端口 PCDN 封杀** | `com.cibn.tv` 除 `80/443/53` 与局域网外全部 `REJECT`（Android 10+）+ 内核 `cibn_pcdn_block.sh`（Android 9-） | 彻底切断 UDP / 高端口 PCDN 上传与 P2P 传输 |
| **2. PCDN 调度 / STUN / 升级** | `pss.alicdn.com`、`-pcdn.`、`-xcdn.`、`stun.cp12.ott.cibntv.net`、`stun.cp12.wasu.tv`、`appupgrade.cp12.*`、`market-m.cp12.*` | 封杀 XCDN 网关、STUN NAT 打洞、静默升级与营销推送 |
| **3. 播放器遥测与埋点** | `mus-nettech.*`、`player-tel-lg.*`、`player-lg.*`、`player-mob-lg.*`、`alarm-acs.*`、`ut.taobao.com`、`adash`、`umeng`、`mmstat` | 拦截播放行为日志回传与阿里系统计埋点 |
| **4. 优酷 & 第三方大屏广告** | `ad.youku.com`（含 `yk-ssp.ad.youku.com`）、`youku-dsp-cdn.youku.com`、`cad/atm/iyes/stat/ems/ykad-data.youku.com`、`miaozhen.com`（秒针）、`reachmax.cn`、`in-neo.cn`、`tanx.com` | 清理优酷 SSP/DSP 程序化广告与第三方监测 |
| **5. 阿里 HTTPDNS 绕过封堵** | `amdc.cp12.ott.cibntv.net`、`amdc.m.taobao.com`、`amdcopen.m.taobao.com`、`amdc-sibling.alipay.com` + 开启 `sniffer.parse-pure-ip` | 防止酷喵绕过系统 DNS 直接拉取裸 IP 广告/PCDN 地址 |
| **6. 国内视频 CDN 直连锁** | `cibntv.net`、`wasu.tv`、`youku.com`、`ykimg.com`、`alicdn.com`、`soku.com`、`mmcdn.cn`、`ens-cache` 全部 `DIRECT` | 保障 `valipl.*` / `ups.*` 正常 4K 播放，**0 流量消耗海外节点** |

> **为什么不封禁 `valipl.*` 和 `liangcang-material.alicdn.com`？**  
> 实测抓取确认：`valipl.cp31.ott.cibntv.net` 是酷喵正片视频流分片 CDN，`liangcang-material.alicdn.com` 承载界面海报与背景物料，误封会导致黑屏或海报空白，因此刻意保留直连。

---

## 四、如何验证已彻底拦截？

播放视频几分钟后，在电脑上执行以下命令即可眼见为实：

```bash
# 1) 查看内核防火墙拦截了多少 PCDN 偷跑包（最后一行 REJECT 计数不断增长即代表正在持续拦死）
adb shell "iptables -nvL CIBN_PCDN_BLOCK && ip6tables -nvL CIBN_PCDN_BLOCK"

# 2) 查看酷喵 UID 的实时内核流量账本（Android 9，核对 UDP TX 字节数不再增长）
adb shell "UID=\$(awk '\$1==\"com.cibn.tv\"{print \$2}' /data/system/packages.list); grep \" \$UID \" /proc/net/xt_qtaguid/stats"

# 3) 查看定位拦截记录（应显示 ignore 及 rejectTime）
adb shell "appops get com.cibn.tv COARSE_LOCATION"
```

如需临时关闭或卸载内核防火墙：

```bash
adb shell "UID=\$(awk '\$1==\"com.cibn.tv\"{print \$2}' /data/system/packages.list); iptables -D OUTPUT -m owner --uid-owner \$UID -j CIBN_PCDN_BLOCK; iptables -F CIBN_PCDN_BLOCK; iptables -X CIBN_PCDN_BLOCK; ip6tables -D OUTPUT -m owner --uid-owner \$UID -j CIBN_PCDN_BLOCK; ip6tables -F CIBN_PCDN_BLOCK; ip6tables -X CIBN_PCDN_BLOCK"
```

---

## 更新日志（Changelog）

### v2.0.0 (2026-12-18)
- 首次开源发布，同时支持 **Android 10+ 免 Root** 与 **Android 9 及以下 Root 盒子**
- 基于酷喵 v14.2.1.1 实时抓包与 `StrategyConfig` 审计，新增拦截：`ad.youku.com`（含 `yk-ssp.ad.youku.com`）、`youku-dsp-cdn.youku.com`、`miaozhen.com`、`reachmax.cn`、`in-neo.cn`、`stun.cp12.*`、`amdc.cp12.ott.cibntv.net`、`player-lg.*`、`player-mob-lg.*`、`alarm-acs.*`、`appupgrade.cp12.wasu.tv`、`market-m.cp12.*`
- 新增 `wasu.tv` 华数牌照备用播放 CDN 直连规则，防止误走代理
- 随仓库提供 IPv4 + IPv6 双栈内核级防 PCDN 脚本 [`scripts/cibn_pcdn_block.sh`](./scripts/cibn_pcdn_block.sh)

### v1.0.0
- 初始版本：提取自 [tcl-flclash-adblock](https://github.com/mindisruption/tcl-flclash-adblock) 的酷喵核心去广告与 Android 9 域名直连规则

---

## 相关项目

- 如果你用的是 **TCL / 雷鸟（FFALCON）Android TV**，同时需要封杀 TCL 系统广告与 `UID=1000` 无 SNI 裸 IP 绕过，欢迎查看姊妹项目：[mindisruption/tcl-flclash-adblock](https://github.com/mindisruption/tcl-flclash-adblock)。

## License

本项目基于 [MIT License](./LICENSE) 开源。
