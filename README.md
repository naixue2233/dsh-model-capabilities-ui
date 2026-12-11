# @custom/dsh-model-capabilities-ui

在官方**模型菜单**（模型 / 推理等级 / 启用智能体团队协作）里加一行 **图片输入** 开关。

位置用官方插槽 `conversation.input.model.options` —— 这是模型菜单在模型、推理等级之后追加会话选项的地方，
所以这一行正好落在推理等级滑块下方，样式与「启用智能体团队协作」那行一致。

推理等级**不重复实现**：交给 `dsh-codex-effort-slider` 的滑块。

| 文件 | 作用 |
|---|---|
| `lib/index.js` | 宿主半边。`export function apply() {}` —— 只为了让本包成为 cordis 树上的一行，客户端 bundle 才会被打包进 `__DSH_BOOT__` |
| `lib/client.js` | 客户端半边。`window.__ModuleLoader__.load` 注册进 `conversation.input.model.options` |
| `cordis.patch.yml` | 插入一行，`name` **必须**等于 package name（带 scope） |

开关状态存在浏览器 `localStorage` 的 `dsh-model-capabilities-ui.imageInput`（默认开）。

## 验证

```powershell
node check.mjs
```

用桩版加载器跑一遍 `client.js`：模块 id、`exports.apply`、插槽注册、渲染结构、a11y 属性、
菜单锁定时禁用、切换后落盘。

## 安装 / 生效

```powershell
dsh plugin --profile desktop add link:"D:\dsh-model-capabilities-ui"
```

装完必须**完全退出并重开 DSH Desktop** —— 插件在启动时被读进内存，关窗口不够。

## 现状（重要）

开关的值目前**只存在 localStorage**，还没有接到真正的模型请求上：宿主进程读不到渲染进程的
localStorage，跨这一层要走 DSH 的配置/服务通道。现在的效果是「能存能读、不改变模型行为」。
