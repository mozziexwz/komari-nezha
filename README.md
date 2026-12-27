# nezha

基于 [nezha-dash-v1](https://github.com/Akizon77/nezha-dash-v1) 二次开发的 [Komari Monitor](https://github.com/komari-monitor/komari) 自定义主题。

## 功能特性

### 流量进度条
- 服务器卡片内置流量使用进度条（无需外部脚本）
- 支持所有流量计算模式：`sum`（双向）、`max`、`min`、`up`、`down`
- 基于使用百分比的 HSL 渐变色（绿 -> 黄 -> 红）
- 轮播显示：使用百分比、重置倒计时、计费类型
- 通过服务器 ID 精确匹配（避免重名导致的匹配问题）

### 增强标签系统
- 支持以 `;` 分隔多个标签（匹配 Komari 后端格式）
- 颜色标签：在标签后追加 `<颜色>` 指定颜色，例如 `So-net<red>;CDN<blue>`
- 支持所有 [Radix UI 颜色](https://www.radix-ui.com/themes/docs/theme/color)：Gray、Gold、Red、Blue、Green、Purple、Teal、Sky 等
- 自动分配颜色：未指定颜色的标签会根据文本哈希自动分配视觉上区分度高的颜色

### 节点网络监控
- 在节点详情页查看 Ping 延迟和丢包率，支持切换时间范围。
- 根据 Komari 后端版本处理丢包对平均延迟的影响。

### 管理员快捷续费
- 登录管理员账号后，即将到期和已过期的节点会显示「已续费」。提前显示的天数取自 Komari 的到期提醒设置，读取失败时默认 7 天。
- 完成付款后，点击「已续费」核对新到期日，可按周期顺延或手动调整。确认后只更新节点到期时间，不会发起付款。
- 过期超过 30 天时从今天起算，否则从原到期日起算。未配置计费周期时默认顺延一个月，请在提交前确认日期。

### 其他改进
- 服务器详情页移除了 GPU 部分（Komari 后端不支持 GPU 数据）
- 页头站点描述从 Komari 后端设置中获取
- 干净的代码库，无外部脚本依赖

## 安装方法

> **旧版升级提醒** 从 v2.0.0 起，主题标识由 `nezha-BITJEBE` 改为 `nezha`，旧设置不会自动迁移。请先记录原有设置，启用新版后在「nezha 主题管理」中重新配置。若已有同名主题，请先备份，详见[升级注意事项](CHANGELOG.md#v200)。

### 方法一：通过 Komari 管理面板上传
1. 从 [Releases](https://github.com/mozziexwz/komari-nezha/releases/latest) 下载 `nezha-dash-theme-v*.zip` 主题包
2. 进入 Komari 管理面板 -> 主题管理
3. 点击上传并选择 zip 文件

### 方法二：从源码构建
```bash
git clone https://github.com/mozziexwz/komari-nezha.git
cd komari-nezha
npm install
npm run build
```
构建产物位于 `dist/` 目录。将 `dist/` 与 `komari-theme.json` 一起打包为 zip 文件，上传至 Komari 即可。

## 配置说明

### 流量限制
在 Komari 后端按服务器设置：
- `traffic_limit`：流量上限（字节）
- `traffic_limit_type`：`sum` | `max` | `min` | `up` | `down`

流量重置倒计时优先使用 Komari 1.7.0 返回的 `traffic_cycle_end`。周期结束后显示 0 日，等待后端提供下一周期。这个字段缺失或无效时，主题依次读取以下配置，均未配置时显示 `N/A`。

1. 节点 `tags` 中的 `<TRD:n>`，例如 `<TRD:1>` 表示每月 1 日。
2. 主题设置的「流量重置日覆盖」，可按 UUID、卡片 ID 或名称配置。

`expired_at` 是套餐到期日期，用于资产剩余价值计算，不是流量重置日。

### 标签
在 Komari 后端的标签字段中按服务器设置：
```
So-net<red>;1Gbps<green>;CN2 GIA<blue>
```
- 多个标签以 `;` 分隔
- 追加 `<颜色>` 指定颜色
- 未指定颜色的标签自动分配颜色

## 技术栈

- React 19 + TypeScript
- Vite 6
- Tailwind CSS 3
- TanStack React Query
- Recharts
- Framer Motion
- i18next（中文 / 英文）

## 致谢

- 原始主题：[nezha-dash-v1](https://github.com/Akizon77/nezha-dash-v1)，作者 [Akizon77](https://github.com/Akizon77)
- 监控后端：[Komari Monitor](https://github.com/komari-monitor/komari)

## 贡献者

- [BITJEBE](https://github.com/BITJEBE) - 项目所有者
- [Claude](https://claude.ai) - AI 辅助开发

## 许可证

Apache License 2.0
