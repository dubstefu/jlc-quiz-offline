# JLC Quiz Offline

适用于嘉立创题库（考试星）的 Microsoft Edge 扩展。它用本地题库识别题干、选项和题图，预览匹配结果，并按顺序勾选匹配题。整个流程在浏览器内完成，无需联网搜题或配置 API Key。

[![Release](https://img.shields.io/github/v/release/dubstefu/jlc-quiz-offline)](https://github.com/dubstefu/jlc-quiz-offline/releases/latest)
![Microsoft Edge](https://img.shields.io/badge/Microsoft%20Edge-Manifest%20V3-0078D7)
[![License](https://img.shields.io/badge/Code-MIT-green)](LICENSE.txt)

[功能](#功能) · [安装](#安装) · [使用](#使用) · [题库与许可](#题库与许可)

## 功能

- **离线匹配**。内置 297 条基础题库记录和 26 条社区补充记录，覆盖单选、多选、判断和部分图文题。选项换序后仍能按内容匹配。
- **预览和逐题勾选**。先看匹配数量，再开始处理。每隔 4 秒处理一道匹配题，匹配 30 题约需两分钟，随时可以停止。
- **保留已有作答**。页面状态变化时会重新核对，已选答案保持原样。试卷由用户自行核对和提交。

## 安装

1. 从 [Releases](https://github.com/dubstefu/jlc-quiz-offline/releases/latest) 下载 `jlc-quiz-offline-v*.zip` 并解压。
2. 在 Edge 打开 `edge://extensions`，开启「开发人员模式」。
3. 点击「加载解压缩的扩展」，选择解压后包含 `manifest.json` 的 `jlc-quiz-offline` 文件夹。

如果从 Git 克隆仓库，也可以直接在第三步选择仓库根目录。更新时，把新版文件放入原来的加载目录，在扩展管理页点「重新加载」。

## 使用

1. 打开嘉立创网页版的答题页。页面右下角会出现「嘉立创离线题库」面板。
2. 点击「预览匹配」，查看可勾选题数、已答题数和待核对题数。
3. 点击「逐题勾选」开始。需要中断时点击「停止」，已勾选的题会保留。

若面板没有出现，先确认扩展已启用，再重新打开答题页。图片决定答案的题需要题图标识匹配。题面改写、页面结构变化或题库缺题都会影响覆盖率。

## 题库与许可

- `bank.js` 整理自 You099i 的公开 JSON，保留题干、选项、参考答案和静态题图标识。[题库仓库](https://github.com/you099ior-ops/JLC_Exam_JiaLiChuang_TiKu)
- `community-bank.js` 摘录并结构化了两篇社区文章的题目和参考答案，按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供。[【EDA学习】嘉立创题库](https://blog.csdn.net/qq_42108414/article/details/145672176) · [嘉立创题库考试](https://blog.csdn.net/m0_53870075/article/details/154192865)
- 扩展代码采用 MIT 许可。考试星页面定位参考了 Norlive666 的项目。[许可证](LICENSE.txt) · [JLC Exam Helper](https://github.com/Norlive666/jlc-exam-helper)

社区题库收录的是历史题面和参考答案。设计 PCB 或下单时，请以嘉立创当前的工艺参数为准。[嘉立创 PCB 工艺能力表](https://www.jlc.com/portal/vtechnology.html)

欢迎在 [Issues](https://github.com/dubstefu/jlc-quiz-offline/issues) 提交漏匹配、答案差异或兼容性反馈。
