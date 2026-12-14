# Fallout 4 Extension (Steam AppID: 377160)

小黑盒 Mod 管理器《辐射 4》（Fallout 4）官方适配扩展，复用 `@heybox-mod-extensions/engine-utils/bethesda` 共享引擎层。

## 支持能力

- **安装器路由**：FOMOD（含 UTF-16LE/BE、`Data/` 插件 `Active/Inactive/Missing` 状态、`gameDependency`/`f4seDependency`/`fommDependency` 解析）、F4SE 脚本扩展、ENB / ReShade（优先 `WrapperVersion/`）、根目录注入/Preloader（`Root/`、`IpHlpAPI.dll`、`xSE PluginPreloader.xml` 等）、裸 F4SE DLL 插件、标准 `Data/` 与 Gamebryo Stop-Folder 自动识别（含多版本目录选择弹窗）、自动豁免 `PersistantSubgraphInfoAndOffsetData.txt` 冲突。
- **插件加载顺序**：读取 `Fallout4.ccc` 与官方 DLC 主文件并固定置顶，原生二进制解析 TES4 插件头（`ESM`/`ESL`/`MAST` 主文件依赖），按 `00-FD`（上限 254）与 `FE 000-FE FFF`（上限 4096）计算真实槽位，支持单插件启用/禁用开关、一键按主文件依赖拓扑排序，实时同步 `LocalAppData\Fallout4\plugins.txt`（`*` 前缀 Latin-1）与 `loadorder.txt`（自动兼容 Steam / GOG / Epic / Xbox 目录）。
- **Archive Invalidation & INI 合并**：自动配置 `Documents\My Games\Fallout4\Fallout4Custom.ini`（`bInvalidateOlderFiles=1`、`sResourceDataDirsFinal=`）并回溯官方 `.ba2` 时间戳；多 Mod 改动 `Fallout4Custom.ini` 时自动合并并保留玩家自定义项。
- **工具箱集成**：F4SE 启动器（检测游戏 PE 版本与 `f4se_*.dll` 匹配度、缺失 Archive Invalidation 一键修复、启动前自动同步加载顺序），以及 BodySlide、LOOT、FO4Edit、Wrye Bash、Creation Kit 探测与外部排序回写同步。
