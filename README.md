<p align="center">
  <img src="images/icon.png" alt="CS2 比赛数据下载器图标" width="96" height="96" />
</p>

<h1 align="center">CS2 比赛数据下载器</h1>

<p align="center">
  本地运行的轻量工具：用<strong>完美世界电竞 App</strong> 扫码登录，按本人或目标玩家的 SteamID64 读取<strong>国服官匹</strong>和<strong>完美平台</strong>战绩，原样导出原始比赛 JSON 或批量 ZIP 压缩包。
</p>

- **免配置运行**：Releases 提供自带 Node 运行环境的 Windows / macOS 压缩包，解压双击即可使用。
- **支持单人查询与多玩家增量同步**：既可单人浏览勾选或快捷导出最近场次，也可维护常用好友 SteamID 名单，按各自上次水位增量拉取新比赛并跨账号自动去重打包。
- **数据原样保留**：完整保存接口返回的比赛 `data` 与大整数精度，不做裁剪或改写。
- **仅限本机安全运行**：服务只监听 `127.0.0.1`，登录凭证仅保留在内存中，不落盘、不上传任何第三方服务器；登录头像经本机同源代理加载，不依赖外部防盗链环境。

---

## 快速使用（无需安装开发环境）

1. 打开本仓库右侧的 **Releases** 页面，下载对应系统的最新压缩包并解压：
   - **Windows (x64)**：下载 `...-win32-x64.zip`
   - **macOS (Apple Silicon)**：下载 `...-darwin-arm64.zip`
2. 启动工具：
   - **Windows**：双击 `启动下载器.bat`，等待自动打开浏览器页面。
   - **macOS**：双击 `启动下载器.command`，等待自动打开浏览器页面。
   > 若 macOS 提示“无法验证开发者”，请在 **系统设置** → **隐私与安全性** 中选择 **「仍要打开」**；若 Windows Defender SmartScreen 提示未知发布者，点击 **「更多信息」→「仍要运行」** 即可。
3. **退出方式**：使用完成后点击页面右上角 **「退出服务」**，程序会清空内存登录状态与本机临时文件并自动关闭（仅关闭浏览器标签页不会退出后台程序）。

---

## 界面预览与操作流程

### 1. 扫码登录

启动后在左侧 **账号登录** 面板使用完美世界电竞 App 扫码并在手机端确认登录：

![1. 扫码登录](images/01-login.png)

### 2. 多玩家增量同步

在 **多玩家增量同步** 标签页添加或批量粘贴 17 位 SteamID64（名单与各自同步水位仅保存在本机用户配置目录的 `players.json`，不含登录凭证）。勾选需要同步的平台与模式（**增量** / **全量**），点击 **「增量导出」** 即可自动拉取新比赛、跨玩家去重并打包为单个 ZIP：

![2. 多玩家增量同步](images/04-multi-sync.png)

### 3. 单人列表查询与选择

切换到 **单人列表查询** 标签页，选择查询「本人」或「指定 ID」、切换「国服官匹」或「完美平台」后点击 **「加载列表」**；可勾选单场或多场点击 **「导出已选」**，也可直接使用「近 10 / 50 / 100 / N 场」快捷导出：

![3. 单人列表查询与选择](images/02-matches.png)

### 4. 下载导出结果

任务完成后，在左侧 **导出任务** 面板点击 **「下载 ...」** 即可保存单个 `.json` 或 `.zip` 压缩包；若部分场次因网络波动失败，仍可下载已完成的结果并单独重试失败项：

![4. 导出任务与结果下载](images/03-export.png)

---

## 导出文件说明

### 1. 数据无损约定

- 默认导出的单场 JSON 取自比赛详情接口响应中的完整 `data` 对象（不含外层 `statusCode` 等包装信息）。
- 完整保留所有字段、嵌套结构、全部参与者信息、未知字段、原始数值与顺序；不重算 Rating、不补零、不调整队伍、不注入工具自定义字段。
- SteamID 及超长整数均在解析与序列化阶段保持原始精度，不会因 JavaScript 普通数字精度上限（`2^53 - 1`）而失真。

### 2. 文件组织结构

- **单场导出（未勾选「附带 raw/」）**：直接下载单个 JSON 文件，命名格式为 `<来源>-<比赛ID>.json`（例如 `official-LOCAL-demo1234567890ab.json`）。
- **批量导出，或勾选「附带 raw/」的单场导出**：下载 `cs2-matches-<导出时间>.zip`，结构如下：

```text
cs2-matches-2026-11-29_13-30-00.zip
├── manifest.json                         # 批次清单：来源、目标玩家、数量统计、成功与失败列表
├── matches/
│   ├── official-LOCAL-xxx.json           # 无损提取的完整比赛 data 对象
│   └── perfectworld-PVP-xxx.json
└── raw/                                  # 仅勾选“附带 raw/”时生成
    ├── list/page-001.json                # 列表接口原始响应正文（未重新序列化）
    └── matches/official-LOCAL-xxx.json   # 详情接口原始响应正文（未重新序列化）
```

> 提示：可查询的历史深度与他人战绩可见性以完美电竞接口实际返回和账号权限为准；若接口实际场次少于请求的 N 场，会按实际数量导出并在清单中如实记录。

---

## 隐私与安全边界

- 工具不收集、不保存账号密码。
- 登录凭证（token）、二维码访问参数、头像缓存与会话状态仅存放在本机进程内存中，**不会写入日志、配置文件、`manifest.json`、`raw/` 或导出文件**。
- 多玩家名单与同步水位仅保存在本机应用配置目录（macOS：`~/Library/Application Support/pw-match-downloader/players.json`；Windows：`%APPDATA%\pw-match-downloader\players.json`；Linux：`~/.config/pw-match-downloader/players.json`）。
- 本地后端仅绑定 `127.0.0.1`，并校验请求 `Host`、`Origin`、`Sec-Fetch-Site` 与客户端请求头，防止其他网页跨域调用。
- 关闭会话（退出登录 / 退出服务）后立即清除内存状态及临时目录，不提供跨重启登录态保留。

---

## 本地开发与打包

环境要求：Node.js `>= 20.11.0`（推荐 Node 22 LTS），支持 Windows / macOS / Linux。

```sh
# 安装依赖
npm install

# 开发模式（同时启动后端与 Vite 前端热更新）
npm run dev

# 类型检查与自动化测试
npm run typecheck
npm test

# 构建生产产物（dist/ui 与 dist/server）
npm run build

# 启动已构建的本地服务并自动打开浏览器
npm run start
```

### 目录结构

```text
├── src/
│   ├── ui/                      # React 前端、设计令牌与样式
│   │   ├── components/          # 登录、任务进度、多玩家同步、单人查询、头像等独立组件
│   │   ├── api.ts               # 本地 API 请求封装
│   │   ├── format.ts            # 地图、时间与状态文案格式化
│   │   ├── tokens.css           # 由 design-tokens.json 编译生成的 CSS 变量
│   │   └── styles.css           # 页面样式
│   ├── server.ts                # Express 本地服务、头像同源代理与本机请求保护
│   ├── provider/perfectworld.ts # 完美电竞扫码、头像回退、列表与详情接口封装
│   ├── players-store.ts         # 多玩家名单与增量水位本地存储
│   ├── json-lossless.ts         # 严格 UTF-8 与无损大整数 JSON 处理
│   ├── jobs.ts                  # 去重、限速重试、多玩家增量同步、取消与过期续传
│   └── export.ts                # 单场 JSON / 批量 ZIP 与清单生成
├── scripts/
│   ├── dev.mjs                  # 跨平台本地联动开发启动脚本
│   └── package-release.mjs      # 生成含 Node 运行时与启动器的发布目录
├── tests/
│   ├── fixtures/                # 脱敏模拟样本
│   ├── json-lossless.test.ts    # 大整数与异常 JSON 校验测试
│   └── downloader.test.ts       # 登录、头像代理、多玩家同步、导出与本地防护测试
├── design-tokens.json           # 视觉设计令牌真源
├── PROJECT_DESIGN.md            # 项目视觉与排版规范
└── .github/workflows/
    └── release.yml              # 推送 v* 标签时自动构建 Windows / macOS Release
```

### 自动发布（GitHub Actions）

打上 `v` 开头的版本标签并推送到 GitHub 后，[release.yml](.github/workflows/release.yml) 会分别在 macOS（`darwin-arm64`）与 Windows（`win32-x64`）云端环境完成检查、打包并附带 Node 22 LTS 运行时发布到 **Releases** 页面。
