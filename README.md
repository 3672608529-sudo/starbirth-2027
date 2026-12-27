# 星启2027 / Starlight New Year

一个用 Canvas 透视粒子、动态烟花和 MediaPipe 实现的交互式新年祝福网页。允许游客在自己的设备上自定义颜色、祝福语和照片；所有照片与设置只存储在访客的浏览器，无上传服务。手势识别需 HTTPS 或 localhost 和明确的摄像头授权。

## 部署

将此目录的全部静态文件发布到任意支持 HTTPS 的静态网站托管服务。页面不需要构建或后端；保留 `assets` 文件夹和相对路径。GitHub Pages 使用根目录和 `.nojekyll`。

MediaPipe Tasks Vision 和 Hand Landmarker 模型来源与许可见 assets/mediapipe/NOTICE.txt 及 LICENSE-2.0.txt。
