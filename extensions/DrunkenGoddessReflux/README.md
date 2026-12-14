# Drunken Goddess Reflux（酒鬼女神的酒诡 / PUKEY GODDESS SHOT TRICK）

Steam AppID `4150720`，UE5（IoStore）游戏扩展。

## 游戏目录结构

```
PUKEY_GODDESS_SHOT_TRICK/
├── PUKEY_GODDESS_SHOT_TRICK.exe                                      启动器 / 校验可执行文件
├── Engine/                                                           UE5 引擎目录
└── PUKEY_GODDESS_SHOT_TRICK/
    ├── Binaries/Win64/
    │   ├── PUKEY_GODDESS_SHOT_TRICK-Win64-Shipping.exe               UE5 Shipping 主程序
    │   ├── dwmapi.dll                                                UE4SS 代理 DLL（前置检测）
    │   ├── version.dll                                               第三方代理 DLL（Proxy Mod）
    │   └── ue4ss/
    │       ├── UE4SS.dll                                             UE4SS 运行时（前置检测）
    │       ├── UE4SS-settings.ini
    │       └── Mods/                                                 UE4SS Lua / DLL Mod
    ├── Config/
    └── Content/
        └── Paks/
            ├── global.ucas / global.utoc                             UE5 IoStore 容器
            ├── ~mods/                                                普通 Pak / IoStore Mod
            └── LogicMods/                                            UE4SS Blueprint LogicMod
```

## 前置依赖（UE4SS）

- `setup` 与 `getExtensionRequiredMods` 会同时检查：
  - `PUKEY_GODDESS_SHOT_TRICK/Binaries/Win64/dwmapi.dll`
  - `PUKEY_GODDESS_SHOT_TRICK/Binaries/Win64/ue4ss/UE4SS.dll`
- 任一缺失时返回 `EXTENSION_REQUIRED_MODS_MISSING`，请求安装 `UE4SS for Drunken Goddess Reflux`（小黑盒 `mod_id: 149829`），并在本地 Mod 列表中标记为「前置模组」。

## 支持的 Mod 类型与优先级

安装器优先级从小到大依次匹配：

1. **UE4SS 本体（`4150720-ue4ss`, priority 1）**：包含 `dwmapi.dll`（或 `xinput1_3.dll` / `xinput1_4.dll` / `UE4SS-settings.ini`）以及配套 `ue4ss/UE4SS.dll`（或平铺 `UE4SS.dll`），部署至 `PUKEY_GODDESS_SHOT_TRICK/Binaries/Win64/`；易变配置文件标记为 `verification: 'exists', conflictPolicy: 'overwrite'`。
2. **混合组合包（`4150720-combo`, priority 10）**：同时包含 PAK / UE4SS Mod / `version.dll` 代理中任意两类及以上载荷的非 Root 归档，按源路径去重分流安装。
3. **UE4SS LogicMod（`4150720-logic-mod`, priority 11）**：含 `LogicMods/` 及其 `.pak`/`.utoc`/`.ucas`，部署至 `Content/Paks/LogicMods/`。
4. **UE4SS Script Mod（`4150720-ue4ss-script`, priority 14）**：含 `Scripts/**.lua`，支持一包多 Mod，部署至 `ue4ss/Mods/<ModName>/` 并自动补齐 `enabled.txt`。
5. **UE4SS DLL Mod（`4150720-ue4ss-dll`, priority 15）**：含 `dlls/**.dll`，支持一包多 Mod，部署至 `ue4ss/Mods/<ModName>/` 并自动补齐 `enabled.txt`。
6. **UE4SS Mod Folder / 裸 Lua（`4150720-ue4ss-mod-folder`, priority 16）**：对齐 Vortex 扩展的 `ue4ss/Mods/<Mod>`、`Mods/<Mod>`、`<Mod>/enabled.txt` 以及散装 `.lua`。
7. **Project Content（`4150720-content`, priority 17）**：归档根或单层包装下的 `Content/`、`Config/`、`Binaries/` 目录树，部署至 `PUKEY_GODDESS_SHOT_TRICK/`。
8. **UE5 Pak（Paks 目录树，`4150720-pak-alt`, priority 25）**：位于非 `~mods`/`LogicMods` 的 `Paks/` 目录树，保留相对路径部署至 `Content/Paks/`。
9. **UE5 Pak（`4150720-pak`, priority 30）**：`.pak` 或完整 `.utoc`+`.ucas` IoStore 组合（校验成对完整性，拒绝孤立 `.sig`），扁平部署至 `Content/Paks/~mods/`。
10. **Binaries / Proxy DLL / ReShade（`4150720-binaries`, priority 35）**：包含 `version.dll`（对齐 Vortex `proxyFiles` 规则，整目录伴随文件一并部署）、`ReShade.ini`、非 UE 用户配置的预设 `.ini`、散装 `.dll` 或 `Win64/` 子树，部署至 `PUKEY_GODDESS_SHOT_TRICK/Binaries/Win64/`。
11. **Root 游戏目录（`4150720-root`, priority 40）**：含 `PUKEY_GODDESS_SHOT_TRICK/` 或 `Engine/` 顶层目录的游戏相对路径归档，自动剥离外层包装目录。
12. **FOMOD 安装包（`4150720-fomod`, priority 100）**：统一通过 `fomod-utils` 处理，并将输出路径规范化为游戏根目录相对路径。

## 开发与验证

```bash
cd extensions/DrunkenGoddessReflux
pnpm lint
pnpm test
pnpm build
```
