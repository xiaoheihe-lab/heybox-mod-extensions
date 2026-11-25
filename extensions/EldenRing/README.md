# ELDEN RING（Steam 1245620）

入口为 `Game/eldenring.exe`。艾尔登法环自带 Easy Anti-Cheat（EAC），本适配器采用**安全离线启动器方案**：

- **不部署 `dinput8.dll`**，不修改 `start_protected_game.exe` 或 Steam 启动参数；玩家通过 Steam 正常点击「开始游戏」始终保持 100% 原版与 EAC 完整，避免封号或拦截风险。
- 前置包安装到 `Game/`，包含 `.heybox-souls-loader/{modengine2.dll, lua.dll, modengine2_launcher.exe}`、`modengine.toml` 与 `heybox-souls-loader.json`。
- 管理器工具栏提供 **「ModEngine 2 离线启动」**（经 SDK `registerModTool` 调用 `modengine2_launcher.exe` 以离线模式启动 `eldenring.exe` 并注入同源核心）；若检测到异常残留的 `Game/dinput8.dll` 会显示 EAC 风险提示。
- 支持五类安装包路由：
  1. **Seamless Co-op**（含 `ersc_launcher.exe`）：安装到 `Game/`，同时提供独立「Seamless Co-op 启动器」工具按钮，并在启用 ModEngine 2 前置时自动将 `SeamlessCoop\ersc.dll` 合并进 `modengine.toml` 的 `external_dlls`。
  2. **前置 / 根目录包**（含 `heybox-souls-loader.json` 或代理 DLL）：安装到 `Game/`。
  3. **结构化资源 Mod**（`chr/`、`parts/`、`map/`、`param/`、`regulation.bin` 等）：部署到 `Game/heybox-mods/`。
  4. **外部 DLL Mod**（非代理、非游戏原生 `.dll` + 配置文件）：部署到 `Game/heybox-dll-mods/<mod>/`，并通过 VFS `registerFileMerge` 事务性合并到 `Game/modengine.toml` 的 `external_dlls`。
  5. **资源 + DLL 混合包**：分别部署到 `Game/heybox-mods/` 与 `Game/heybox-dll-mods/<mod>/`，并同步合并 `modengine.toml`。

每次启用资源、DLL 或混合 Mod 均校验前置文件完整性、Steam 身份、`launchMode=launcher`、受控 `modengine.toml` 结构及全部 `.dll`/`.exe` 的 SHA-256。尚无正式发布的前置 Heybox Mod ID，当前沿用手动前置提示。
