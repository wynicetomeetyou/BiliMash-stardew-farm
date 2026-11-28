# BiliMash · 星露谷风种田

你你你也想在 B 站玩《星露谷物语》吗？来首页挑张视频封面，当你的第一块田。翻土、播种、浇水，等长熟了就去收菜。

**[下载原样安装 ZIP（v0.5.5）](https://github.com/wynicetomeetyou/BiliMash-stardew-farm/releases/download/v0.5.5-original/BiliMash-stardew-farm-v0.5.5.zip)** · [观看 B 站展示视频](https://www.bilibili.com/video/BV1WDxk6bEVD/)

## 安装

1. 下载上面的 ZIP 并全部解压。
2. 在桌面 Chrome 地址栏打开 `chrome://extensions`，开启「开发者模式」。
3. 点「加载已解压的扩展程序」，选直接含有 `manifest.json` 的文件夹。
4. 打开或刷新 B 站。

## 怎么玩

打开 B 站首页，点「创建」进农场。拿起锄头，点一张视频封面翻地，再选种子播种。浇完水就去睡觉，让作物长一长。底栏的手形按钮可以看操作，「更多玩法」里还有商店、出货箱和除草设置。可选的自然语言除草需要另外配置本机模型服务。

## 从源码构建

下面的步骤用于构建本仓库的 v1.0.1 源码。如果你想玩原样版，直接用上面的安装 ZIP。

使用 Node.js 24 或更新版本，在仓库目录运行以下命令。运行素材在 `extension/`，构建输出为可加载的 `dist/extension`。

```powershell
npm ci
npm run check
npm run build
```

图像、音频和作物数据的生成脚本在 `tools/`，需要 Python 和 Pillow。

## 许可证

项目原创代码、美术、模型和合成音频采用 MIT，署名 `BiliMash contributors`。第三方代码、工具图标与依赖按其原许可提供。本项目为面向 B 站网页的非官方扩展。 [项目许可证](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
