# Skyrim Special Edition / Anniversary Edition Extension (Steam AppID: 489830)

小黑盒 Mod 管理器《上古卷轴 5：天际 特别版 / 周年纪念版》（Skyrim SE / AE）官方适配扩展，复用 `@heybox-mod-extensions/engine-utils/bethesda` 共享引擎层。

## 支持能力

- **安装器路由**：FOMOD（含 UTF-16LE/BE、`Data/` 插件 `Active/Inactive/Missing` 状态、`gameDependency`/`skseDependency`/`fommDependency` 解析）、SKSE64 脚本扩展、ENB / ReShade（优先 `WrapperVersion/`）、根目录注入器（如 SSE Engine Fixes Part 2 的 `d3dx9_42.dll`/`tbb.dll` 或 `Root/` 目录）、裸 SKSE DLL 插件、标准 `Data/` 与 Gamebryo/现代生态 Stop-Folder（`SKSE`/`CalienteTools`/`Nemesis_Engine`/`Pandora_Behaviour_Engine`/`SkyPatcher`/`SPID`/`KID`/`BaseObjectSwapper` 等）。
- **插件加载顺序**：读取 `Skyrim.ccc` 与官方主文件固定置顶（完整兼容 SE 1.5.97 / AE 1.6.x 及 74+ Creation Club 插件），原生解析 TES4 插件头并预警老滚 5 原版 Form 43 插件，实时计算 `00-FD`（254 上限）与 `FE 000-FE FFF`（4096 轻量 ESL 上限）槽位，支持单插件启用/禁用开关与一键拓扑排序，自动兼容 Steam / GOG / Epic / Xbox 的 `LocalAppData` 与 `My Games` 目录。
- **Archive Invalidation & INI 合并**：自动配置 `Skyrim.ini` 并支持 `SkyrimCustom.ini`/`Skyrim.ini`/`SkyrimPrefs.ini` 多 Mod 合并与玩家改写保留。
- **工具箱集成**：SKSE64 启动器（校验 `SkyrimSE.exe` PE 版本与 `skse64_*.dll` 匹配度、一键开启宽松文件加载、启动前同步加载顺序），以及 BodySlide、Pandora Behaviour Engine+、Nemesis、FNIS、LOOT、SSEEdit、Wrye Bash、Creation Kit 探测。
