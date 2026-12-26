# 许可与依赖

本仓库的语音适配代码以 GPL-3.0-only 发布，完整条款见 [LICENSE](LICENSE)。本项目与 DeepSeek、ASKA 上游和相关角色权利方没有官方关联。

原项目由 EStriland 在 [B 站演示](https://www.bilibili.com/video/BV12K1sz5E2w/) 中介绍。测试环境为 ASKA Windows 日语版 2026.11.27-rc7，包修订号 2。关于程序、角色和声线的许可范围，参见 [ASKA 上游组件声明](https://github.com/estriland/ASKA/blob/main/app/THIRD_PARTY_NOTICES.md) 及对应便携版的随包说明。

- [ASKA](https://github.com/estriland/ASKA) 提供本地推理接口，插件调用其本机实现。程序、角色素材、声线参数及第三方库各自适用相应许可。请参阅本机 ASKA 的 README.md 与 THIRD_PARTY_NOTICES.md。上游便携版将其有权许可的角色资料与专用声线用途限定为个人非商业学习研究。本插件不分发、不授予角色、声音表演、声音参数、音频样本或模型权重的使用或再发布权。
- [OPUS-MT Chinese → Japanese](https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-zh-ja) 由赫尔辛基大学语言技术研究组开发，模型卡标注 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。安装脚本下载用户本机使用的副本，并通过 CTranslate2 转为 INT8 格式。转换是本项目的本地处理步骤。参见 [OPUS-MT 论文](https://aclanthology.org/2020.eamt-1.61/)。
- [SentencePiece](https://github.com/google/sentencepiece) 是安装脚本另行下载的分词依赖，采用 Apache-2.0。推理还依赖用户本机的 [CTranslate2](https://github.com/OpenNMT/CTranslate2)、faster-whisper 和 Qwen3-TTS 环境。本包不包含这些库或对应模型文件。
- [GPT-SoVITS v2](https://github.com/RVC-Boss/GPT-SoVITS/tree/a7e38f93f1ad8d263093ca26ce0dea3fb7080ea2) 的可选安装器下载上游源码并在本地保留其 LICENSE，适配 PyTorch 类型导入和纯 Python 结巴分词，使用 pypinyin。预训练文件来自 [GPT-SoVITS 模型库](https://huggingface.co/lj1995/GPT-SoVITS) 的[魔搭镜像](https://modelscope.cn/models/AI-ModelScope/GPT-SoVITS)。安装清单与摘要见 gsv-assets.json。各依赖、词典、权重及录音遵循各自许可，插件未捆绑这些文件。
- 一键配置在缺少可用解释器时使用 [Python 3.12.10 Windows x64 的 NuGet 包](https://www.nuget.org/packages/python/3.12.10)。下载时校验 SHA-512，原包内的许可说明随运行环境保留。Whisper 权重也可由[魔搭镜像](https://modelscope.cn/models/pengzhendong/faster-whisper-small)下载并校验 SHA-256。
- 独立环境安装脚本可按选择下载 [PyTorch](https://pytorch.org/)、[Transformers](https://github.com/huggingface/transformers)、[faster-whisper](https://github.com/SYSTRAN/faster-whisper) 和 [Whisper small](https://huggingface.co/Systran/faster-whisper-small) 等第三方组件。相应许可和使用条件见各项目。本插件源码不含这些组件和权重。
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 提供插件、会话、RPC 和用户界面接口。
