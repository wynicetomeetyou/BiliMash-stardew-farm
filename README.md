# BiliMash · 星露谷风种田

在 B 站首页的视频封面上开垦、播种和收获。

[在 B 站观看 BiliMash 展示视频](https://www.bilibili.com/video/BV1WDxk6bEVD/)

## 下载与安装

在本仓库右侧 **Releases** 打开 `v1.0.1`，从 **Assets** 下载 `BiliMash-window-farm-v1.0.1.zip`。安装 ZIP 含有扩展及运行素材，解压后即可加载。GitHub 自动生成的 `Source code (zip)` 供开发使用。

桌面 Chrome 120 或更新版本的具体操作见 [安装与操作](安装与操作.md)。

## 怎么玩

点「进入农场」，选锄头，点击视频封面翻地。点种子格选樱桃萝卜，再点同一块田播种。浇水后睡觉推进生长，成熟后右键点击作物收获。菜单还有种子商店、出货、钓视频和按关键词除草。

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
