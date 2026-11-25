# Dark Souls III（Steam 374320）

入口为 `Game/DarkSoulsIII.exe`。资源与外部 DLL 加载以 Steam 正常启动生效的前置 Mod 为目标，无需外部 ME2 启动器，也不修改 Steam 启动参数。

- 前置与 DLL 代理包进入 `Game/`，正常处理同名 DLL 冲突、禁用与回滚。
- 结构化资源（`chr/`、`parts/`、`map/`、`param/`、`regulation.bin` 等）进入 `Game/heybox-mods/`。
- 外部 DLL Mod 部署到 `Game/heybox-dll-mods/<mod>/`，并通过 VFS `registerFileMerge` 事务性合并到 `Game/modengine.toml` 的 `external_dlls`；资源 + DLL 混合包同时路由两侧目录。
- 每次启用资源、DLL 或混合 Mod 均检查前置文件完整性、Steam 身份、覆盖目录、受控 `modengine.toml` 结构及全部 DLL 的 SHA-256。

实机验证记录见 `D:/code-github/vortex-extensions/HeyboxSoulsLoader/REAL-GAME-TEST-20261125.md`（2026-11-25 已在 DS3 1.15.2.0 验证 0 报错 `Applied 3 hooks`、`heybox-mods\sound\fdp_mixer.fev` 覆盖命中及 `data1:/` 归档拦截；手动菜单退出 `exitCode=0` 仍待实机人工点退出补齐）。尚无正式发布的前置 Heybox Mod ID，当前沿用手动前置提示。
