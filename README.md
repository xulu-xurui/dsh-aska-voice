# DSH Voice · 本地语音扩展

在 DeepSeek Harness Web 里听回复、用中文听写，或开启连续语音对话。可以保留中文聊天原文，让电脑把回复逐句翻成日语再朗读。

[下载 v2.3.0](https://github.com/xulu-xurui/dsh-aska-voice/releases/download/v2.3.0/dsh-aska-voice-2.3.0.tgz) · [版本记录](https://github.com/xulu-xurui/dsh-aska-voice/releases) · [反馈问题](https://github.com/xulu-xurui/dsh-aska-voice/issues) · [许可与来源](NOTICE.md)

**Windows x64 · DSH Web · GPL-3.0-only**　独立社区插件，安装包名为 dsh-aska-voice。不含角色声线、录音或模型权重。只用 Windows 系统语音时，无需 ASKA、Python 或独立显卡。

## 快速开始

1. 在 DSH Web 的插件管理器中安装上面的 .tgz，或使用下方命令。若使用社区市场，可在收录后搜索 **DSH Voice 本地语音扩展**。
2. 重新启动 DSH 服务，刷新网页，在会话输入区打开 **DSH Voice**。第一次可以选「跳过，仅用系统语音」，选择系统声线后点「试听声线」。
3. 如需其他功能，打开「运行环境」，关联已有环境或勾选缺少的组件，再点「一键安装所选组件」。安装前会在 DSH 所在的 Windows 电脑上弹窗确认。
4. 使用自己的角色声音时，按[声线导入说明](#声线管理与导入)准备并导入可信的模型。截图中的明日香需自行准备 ASKA。

~~~powershell
dsh plugin --profile web add "https://github.com/xulu-xurui/dsh-aska-voice/releases/download/v2.3.0/dsh-aska-voice-2.3.0.tgz"
~~~

> 语音识别、翻译和合成都在 DSH 主机上完成。听写默认填入草稿。连续对话会自动向 DSH 发送转写文本，可能触发工具调用和模型费用。请确认当前会话权限并尽量佩戴耳机。

<p align="center"><img width="380" alt="DSH Voice 设置面板，展示日语朗读、语气、语速和试听控制" src="https://raw.githubusercontent.com/xulu-xurui/dsh-aska-voice/main/docs/settings.png"></p>

## 原项目与声线

感谢 EStriland 发布 [ASKA 源码](https://github.com/estriland/ASKA) 和 [B 站演示《明日香语音agent demo已发布》](https://www.bilibili.com/video/BV12K1sz5E2w/)。明日香声线和对应的 Qwen3-TTS 引擎由 ASKA 提供。本扩展负责 DSH 接入、中译日、语气选择与播放控制。请从原项目了解便携版的获取方式和使用条件。仅下载 GitHub 源码无法获得专用声线。

## 运行环境

适用于 Windows x64、DSH Web。已测 DSH 0.2.1-rc.5 和 Node.js 22。插件本体只包含代码、安装清单和说明。运行组件与导入的声线保存在插件目录外。

| 想使用的功能 | 本机需要准备 | 何时加载 |
| --- | --- | --- |
| 系统原文朗读 | Windows PowerShell 5.1、System.Speech 和桌面语音包 | 选择系统声线播放时 |
| GPT-SoVITS 普通 v2 | v2 公共组件、对应 Python 依赖、自己导入的声线 | 选择这条声线播放时 |
| 明日香、兼容的 Qwen LoRA | 可信的 ASKA 便携版及其基座，支持 BF16 的 NVIDIA 显卡 | 播放对应声线时 |
| 中文回复转日语 | OPUS-MT 中文到日语、SentencePiece、CTranslate2 | 选择中译日时使用 CPU |
| 听写和连续对话 | faster-whisper、对应本地识别模型 | 开麦后收到语音时使用 CPU |

## 一键配置

在已接入本插件的 Windows x64 DSH Web 里打开 **DSH Voice → 运行环境**。只有系统语音时，首次打开会直接显示配置页。已有组件会自动列出。Windows 原文朗读不需要额外安装 Python。

1. 有现成环境时先点「关联已有环境」，在 DSH 主机上选择可信目录并确认。支持 ASKA 根目录、已准备的 DSH Voice 数据目录、带依赖的 Python 3.12 目录、Whisper 模型目录、与清单匹配的 GPT-SoVITS v2 预训练目录。只提供预训练文件时，仍需要补齐引擎和 Python 依赖。原始角色包请在第 5 步导入。
2. 勾选需要的功能。自动模式参考第一块 NVIDIA 显卡、显存及驱动版本，推荐环境仍需通过合成自检。没有合适的显卡可使用 CPU。已安装的环境会优先复用，已有 CPU 版 PyTorch 不会被自动替换为 CUDA 版。
3. 如需更改位置，选择父目录，插件将在其下使用 DSH-Voice-Data。点「一键安装所选组件」，在运行 DSH 的 Windows 桌面确认后开始。网页不能直接传入主机路径、下载地址和安装命令。默认不更改系统 PATH。缺少 Python 3.12 时，安装器校验 NuGet 上的 Python 3.12.10 x64 包并在数据目录建立虚拟环境。按选择下载依赖和公共模型，独立显卡版可能需要十几 GiB 可用空间。角色包和 ASKA 需要自行准备。
4. 保持 DSH 服务运行。页面展示当前步骤、可用空间，以及支持分字节进度的下载任务的大小和速率。关闭面板后可以重新打开查看。下载失败可重试，校验通过的完整文件会复用。部分文件需要从头下载。校验失败时先检查文件来源及存储设备，勿覆盖外部共享模型。
5. 自检完成后点「导入本地模型」，选择可信角色包并试听。GPT-SoVITS 的安装自检使用公共权重和生成的测试信号，在内存中生成音频。角色声音的效果请以导入后试听为准。

路径设置记录在 DSH_HOME（缺省为用户主目录下的 .dsh）的 voice-settings.json。恢复默认路径只重置这些偏好。已导入声线和已下载组件仍保留在磁盘。手动配置的环境变量可能优先于页面设置。若安装按钮未出现，请先检查该功能是否已检测到。

## 使用已有组件

打开 DSH Voice → 运行环境。面板只检查已安装的桌面语音包和关键文件。文件存在不能保证显存、驱动、版本或第三方权重兼容，请再试听一次。缺少某种引擎时，插件会隐藏对应声线，保留已导入的文件。安装后点「重新检测」。若修改了环境变量，请完全退出 DSH 服务，从能读取新变量的环境启动。

- 本机原有目录结构可沿用。插件会检查项目旁的 app。也可把 **ASKA_APP** 设为可信 [ASKA Windows 便携版](https://github.com/estriland/ASKA) 的 app 绝对路径。已测 RC7-r2，无需启动 ASKA 桌面程序。
- 数据根目录由 **ASKA_VOICE_DATA** 指定。未指定时，如检测到便携版，使用 app 同级的 ASKA-DSH/local。其他情况下使用当前用户主目录的 .dsh-voice。以后新增或移除 ASKA 前可先显式指定原数据目录，避免默认位置变化。
- **DSH_VOICE_BANK** 可指定已有的插件声线库，默认使用数据目录下的 voices。原始 .pth 和 .ckpt 文件夹需要通过「管理声线」导入，无法当成已转换的声线库直接读取。
- **DSH_VOICE_PYTHON** 可指定已有 Windows x64 Python 3.12 的 python.exe。默认按功能检查数据目录下的 runtime 虚拟环境和 ASKA 便携 Python，优先使用依赖齐备的独立环境。明日香和兼容 LoRA 仍使用 ASKA 自带 Python。
- **DSH_VOICE_GSV** 可指向插件准备好的 gsv 目录，需匹配本版清单。**DSH_VOICE_GSV_MODELS** 可单独指向已有的 GPT_SoVITS/pretrained_models。其相对路径和文件必须符合 gsv-assets.json。安装器只读校验这些外部模型，缺失或校验失败会停止。选择关联前请确认整个目录来源可信。插件可能检查和执行该目录的 Python 及依赖。
- **DSH_VOICE_WHISPER** 可指定已有 faster-whisper 模型目录。默认优先使用数据目录的 whisper，其次使用 ASKA 的 models/asr/faster-whisper-small。
- 安装脚本和 DSH 应使用一致的变量和本机可信目录。插件不会从网页接受可执行文件路径。Python、ASKA、gsv 和数据目录可能包含会执行的代码，勿指向陌生下载包或公用可写目录。

## 可选的命令行安装

通常直接使用上方的一键配置即可。已有对应功能也可跳过。没有 ASKA 时，可用标准 Windows x64 Python 3.12（含 venv、pip 和 py 启动器）。在插件目录打开 PowerShell，按需要选择以下命令，安装过程中会联网。插件启动不会下载模型。

| 功能 | 选择一条执行 |
| --- | --- |
| GPT-SoVITS，CPU | `py -3.12 setup-runtime.py gsv` |
| GPT-SoVITS，NVIDIA 驱动支持 CUDA 12.9 | `py -3.12 setup-runtime.py gsv --cuda` |
| 中译日 | `py -3.12 setup-runtime.py translate` |
| 听写 | `py -3.12 setup-runtime.py whisper` |

命令末尾加 `--plan` 只预览安装步骤。安装器在数据目录下创建共用的 runtime 虚拟环境，使用 PyPI 和 PyTorch 官方软件源。GPT-SoVITS 和翻译转换需要 PyTorch，选择 CUDA 版会额外下载较大依赖。听写通过魔搭下载 faster-whisper small，备用来源为 Hugging Face。核对 SHA-256 后在本机试加载。GSV 的 CPU 与 CUDA 命令二选一，再次安装另一版本会切换此虚拟环境的 PyTorch。安装器不提供角色声线。

已有 ASKA 便携 Python 时可以复用它。需要中译日才运行下面的命令。安装器校验翻译文件和分词器的 SHA-256，在本机转成 INT8。默认来源为 PyPI 和 ModelScope，可在命令后加 --source huggingface。首次需下载约 420 MB，建议预留 1.5 GB 磁盘。

```powershell
& "$env:ASKA_APP\runtime\python\python.exe" -B -X utf8 .\setup-translation.py
```

## 本地源码安装

在插件源码目录中执行以下命令，保留本地源码目录以供 DSH 加载。

```powershell
dsh plugin --profile web add "link:$PWD"
```

完全退出 DSH 服务再启动。打开会话，在输入区附近点 DSH Voice → 声音设置，选择声线后试听。浏览器可能需要一次主动点击才允许自动播放。

## 使用

### 声线管理与导入

从顶部选择声线，系统自动匹配引擎。选择「管理声线」可以修改名称和头像。使用不超过 64 KB 的 PNG、JPEG 或 WebP。名称、头像、语速、音量和可用的语言、语气、表现力按声线保存在当前浏览器。自动朗读、文本简化为共用设置。切换会停止当前播放，下一次播放按需加载所选声线。合成服务在新进程启动前等待旧进程退出。若另一会话正在合成，请稍后重试。

**只导入来源可信且有权使用的模型和音频。** 在运行 DSH 的 Windows 桌面上解压文件。选择窗口约两分钟后超时。

#### GPT-SoVITS 普通 v2

已用独立安装器准备 gsv 的用户可跳过下面的命令。若复用 ASKA 内置 Python 3.12，可在插件目录中运行以下命令。安装器下载并校验固定版本的 GPT-SoVITS 源码、预训练模型和依赖，合计约 1.2 GB。建议预留 3 GB 以上空间。已安装的机器可以跳过这一步。启动 DSH 时不会下载文件。

```powershell
& "$env:ASKA_APP\runtime\python\python.exe" -B -X utf8 .\setup-gsv.py
```

1. 同一个文件夹里放一份导出的 GPT 推理权重（.ckpt）、一份配套的 SoVITS 生成器推理权重（.pth）、一段 3～10 秒的清晰参考录音。建议使用单人干声。支持 WAV、FLAC 和可解码的 MP3，最大 16 MiB。有多段录音时，选中的一段命名为 reference.wav。
2. 点击「管理声线 → 导入格式 → GPT-SoVITS v2」。选择录音语言并填写录音原话。台词最多 240 字。也可以在录音旁放同名 .txt，或使用 prompt.txt，保存为 UTF-8。选择自动识别时，有日文假名的台词按日语处理，纯汉字按中文处理。
3. 点击「导入本地模型」，选择上述文件夹。文件导入并切换成功后点「试听声线」。日语参考默认中译日，中文参考默认中文朗读。可切换中日两种输出语言，效果取决于模型和参考录音。每句合成完成后分块播放。语气主要由参考音频决定，不使用 ASKA 情绪指令。

导入只接受兼容普通 v2 网络结构的权重，每个模型文件不超过 800 MiB。通过 PyTorch 的 weights_only 受限模式读取，检查张量后转成 SafeTensors，在主机声线库中另存参考音频和逐字稿。请妥善保管，不要上传 local。原始模型、录音和台词不被修改。对不兼容的权重不会回退到任意对象反序列化。该检查不能替代来源验证。当前不支持 v2Pro、v2ProPlus、v3、v4、RVC、训练存档或单独一个 .pth。

#### ASKA 兼容 LoRA

点「管理声线 → 导入本地模型」，在主机弹出的窗口选择直接包含以下四个文件的文件夹。

| 必要文件 | 兼容要求 |
|---|---|
| config.json | Qwen3-TTS 1.7B 12Hz CustomVoice，单说话人，spk_id 为 2158 至 3071，非方言 |
| adapter_config.json | 普通 PEFT LoRA，秩 1 至 128，投影层与本机模板匹配 |
| adapter_model.safetensors | 与当前 ASKA 底模匹配的成对 LoRA 张量，最多 640 MiB |
| speaker_embedding.safetensors | 名为 target_speaker_embedding 的一维 2048 元素声音向量 |

若主机没有弹窗，可在插件目录运行以下 PowerShell 命令，按实际路径替换最后一项，然后点「刷新列表」。

```powershell
node .\lib\import-cli.js "模型文件夹的完整路径"
```

导入器只复制两份 SafeTensors，并基于本机 ASKA 模板重建两份配置。导入文件存放在 ASKA_VOICE_DATA 下的 voices 子目录，默认是 ASKA 便携版 app 同级的 ASKA-DSH/local/voices。相同内容复用已有副本。导入后请试听，文件检查不能保证训练质量、语言能力或发音。已用 ASKA 自有声线副本验证流程，第三方模型需要分别实测。若效果不佳，选回明日香。不要覆盖原始 voice-288。要移出声线，请先切回默认并停用服务，再将相应副本移出 voices 文件夹。

当前不支持直接载入完整 Qwen 权重、CosyVoice、RVC、ONNX 或任意单个模型文件。系统声线依赖本机 Windows 安装情况。听写、连续对话和中译日可分别配置，详见上方运行环境。

### 朗读优化

声音面板标题旁显示插件版本。空闲时显示试听文本，播放时显示当前朗读的句子、进度和可用的日语译文。切换设置后，下次播放生效。

「简化代码和路径」默认打开。插件会在本地翻译和合成前跳过识别出的独立命令、代码块和表格行，把句中的长插件包名、文件路径等换成简短称呼。例如「请勿删除 `package.json`！」会读成「请勿删除这个文件！」。只含代码或地址的回复可能没有语音。关闭此选项可以保留更多技术细节，代码围栏和网址仍会跳过。

简化按文本格式判断，可能省略有用内容或漏掉代码。请对照 DSH 原文核对文件名、命令和参数。此功能不用于敏感数据脱敏。

### 语言与语气

- 想对比语气时，选「日语 · 原文朗读」，把表现力调到「鲜明」，分别选「害羞」和「生气」并点「试听声线」。两次使用同一句日语。「对比旧版」会用平稳语气朗读这句话。试听后切回「中文回复 → 日语朗读」和「自动 · 随内容变化」即可恢复日常设置。
- 自动模式按原句的词语、标点和段落位置选择读法。情绪判断可能有误，固定语气会覆盖自动判断。每次合成存在随机差异。

- 明日香在已配置中译日时默认选择「中文回复 → 日语朗读」。遇到纯日文回复时可选「日语 · 原文朗读」。要回到中文声音，选择「中文 · 原文朗读」。机翻按句处理，可能误译、漏译，特别是术语、数字和否定句。请以原文为准。
- 「自动朗读新回复」只在当前会话可见时处理刚完成的回答。可单独点某条回复下方的「朗读」。代码围栏和链接地址会被过滤。朗读可以随时停止。
- 「听写」使用本地 Whisper，识别结果填入草稿。开启「连续对话」并确认后，在输入框为空时会自动发送识别结果。请戴耳机并检查 DSH 权限，误识别可能触发真实操作或产生模型费用。关麦停止录音，Esc 停止语音，已发送的任务需在 DSH 中单独取消。

## 数据处理

麦克风仅在点击听写或确认连续对话后使用。音频经 DSH 自有连接发给用户的 DSH 主机，插件不另开网络端口。语音、翻译、听写均在该主机处理，不调用外部翻译 API。最近 128 条译文缓存在进程内，空闲约五分钟后随模型进程释放。插件不将译文写回会话，不自行保存录音。浏览器本地存储只记录偏好。DSH 本身仍按用户选定的对话模型、服务商及会话设置处理已发送文本。

## 卸载

在 DSH 插件管理器中删除插件后重启。卸载不会删除自备的 ASKA、导入的声线副本或翻译数据。在清理数据目录前请确认没有其他程序依赖它。
