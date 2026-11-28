# BiliMash · 星露谷风种田

你你你也想在 B 站玩《星露谷物语》吗？来 B 站首页挑张视频封面当你的第一块田。翻土、播种、浇水，等作物长成了就来收菜。

[在 B 站观看 BiliMash 展示视频](https://www.bilibili.com/video/BV1WDxk6bEVD/)

## 下载与安装

直接点 **[下载 BiliMash-window-farm-v1.0.1.zip](https://github.com/wynicetomeetyou/BiliMash-stardew-farm/releases/download/v1.0.1/BiliMash-window-farm-v1.0.1.zip)**。扩展和运行素材都在包里，解压后就能加载。你也可以在仓库右侧的 **Releases** 里打开 `v1.0.1`，到 **Assets** 找同一个文件。GitHub 自动生成的 `Source code (zip)` 供开发使用。

桌面 Chrome 120 或更新版本的具体操作见 [安装与操作](安装与操作.md)。

## 怎么玩

先点「进入农场」，拿起锄头，点一张视频封面翻地。从种子格选樱桃萝卜，再点刚翻好的那块田播种。浇完水就去睡觉，让作物长一长。等它熟了，右键就能收获。打开菜单还能逛种子商店、出货、钓视频，或者按关键词除草。

## 从源码构建

使用 Node.js 24 或更新版本，在仓库目录运行以下命令。运行素材在 `extension/`，构建输出为可加载的 `dist/extension`。

```powershell
npm ci
npm run check
npm run build
```

图像、音频和作物数据的生成脚本在 `tools/`，需要 Python 和 Pillow。

## 许可证

项目原创代码、美术、模型和合成音频采用 MIT，署名 `BiliMash contributors`。第三方代码、工具图标与依赖按其原许可提供。本项目为面向 B 站网页的非官方扩展。 [项目许可证](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
