---
title: vuepress搭建与使用
date: 2026/3/14
tags:
  - vuepress
  - blog
categories:
 - 技术分享
---



# vuepress搭建与使用

# 什么是vuepress

>VuePress 是一个以 Markdown 为中心的静态网站生成器（Static Site Generator, SSG）。你可以使用 [Markdown](https://zh.wikipedia.org/wiki/Markdown) 来书写内容（如文档、博客等），然后 VuePress 会帮助你生成一个静态网站来展示它们。
>
>VuePress 诞生的初衷是为了支持 Vue.js 及其子项目的文档需求，但是现在它已经在帮助大量用户构建他们的文档、博客和其他静态网站

# 配置依赖环境

本次演示安装是在Window 10 Pro系统上演示

## 安装node

版本要求：[Node.js v20.9.0](https://nodejs.org/)

点击下载

![image-20260314152146455](./img/image-20260314152146455.png)

他这里有好几种安装方式，我这里直接下载window exe包

> 自己视情选择下载方式

![image-20260314152248923](./img/image-20260314152248923.png)

下载好直接安装即可

![image-20260314152350510](./img/image-20260314152350510.png)

安装好进行配置环境变量

> 找到系统的高级设置里面的环境变量

![image-20260314152433591](./img/image-20260314152433591.png)

在path中添加如下

```
D:\nodejs为我的node安装路径
D:\nodejs\node_modules\.bin
D:\nodejs\
```

![image-20260314152621053](./img/image-20260314152621053.png)

环境测试

```bash
PS D:\nodejs> node -v
v24.14.0
```

![image-20260314172544326](./img/image-20260314172544326.png)

## 安装pnpm

```bash
npm install pnpm
```

## 安装yarn最新版本

```bash
corepack prepare yarn@stable --activate
```

# 安装vuepress

## 创建一个博客文件夹`core-master`

```bash
mkdir core-master
```

## 使用pnpm安装vuepress

```bash
pnpm add -D vuepress@next vue
```

## 启动vuepress

```bash
pnpm docs:dev
```

## 访问vuepress

> http://localhost:8080/

![image-20260314173020480](./img/image-20260314173020480.png)

# 更换主题

> 由于官方自带的主题不好看，这边找了一个还能够看的过去的主题
>
> 主题官网：https://theme-reco.vuejs.press/

## 安装主题

```bash
PS D:\core-master> npm install @vuepress-reco/theme-cli@1.0.7 -g
PS D:\core-master> theme-cli init
? Whether to create a new directory? No
? What's the title of your project?
? What's the description of your project?
? What's the author's name?
? What style do you want your home page to be?(The 2.x version is the alpha version) blog
PS D:\core-master> yarn & npm install
```

常规报错有如下

```log
The engine "yarn" is incompatible with this module. Expected version ">=2". Got "1.22.22"
```

解决办法

检查node版本，并更新yarn为最新版本

```bash
corepack prepare yarn@stable --activate
```



## 启动主题

```bash
PS D:\core-master> npm run dev

> vuepress-theme-reco-demo@2.0.0 dev
> vuepress dev .

√ Initializing and preparing data - done in 759ms
Re-optimizing dependencies because lockfile has changed

  vite v5.4.21 dev server running at:

  ➜  Local:   http://localhost:8080/
  ➜  Network: http://198.18.0.1:8080/
  ➜  Network: http://192.168.54.1:8080/
  ➜  Network: http://10.0.54.1:8080/
  ➜  Network: http://192.168.1.37:8080/
```

然后访问博客

![image-20260314173525930](./img/image-20260314173525930.png)

# 将vuepress迁移到腾讯edgeone

## edgeone是什么？

> [EdgeOne](https://console.cloud.tencent.com/edgeone/)（Tencent Cloud EdgeOne）是腾讯云推出的一款集安全防护与网络加速于一体的边缘安全加速平台，被定位为“下一代CDN”。

## 创建gitee仓库

[Gitee](https://gitee.com/)

### 点击新建仓库

![image-20260314181312819](./img/image-20260314181312819.png)

### 输入相关信息，仓库名称自定义

> 信息输入完毕之后点击创建，仓库需要开源

![image-20260314181354009](./img/image-20260314181354009.png)

## Git推送vuepress文件至仓库

### 进入博客文件夹

```bash
PS D:\nodejs> cd ..\core-master\
```

### 初始化文件夹

```bash
PS D:\core-master> git init
Reinitialized existing Git repository in D:/core-master/.git/
```

### 设置邮箱

```powershell
PS D:\core-master> git config --global user.email "hj580231@126.com"
```

### 设置用户名

```powershell
PS D:\core-master> git config --global user.name "HaoJueTrace"
```

### 添加远程仓库origin

```bash
PS D:\core-master> git remote add origin https://gitee.com/hj580231/my-blog.git
```

### 创建本地分支：`master`

```bash
PS D:\core-master> git checkout -b master
```

### 从远程仓库的`master`分支拉取最新的更改到本地仓库

```bash
PS D:\core-master> git fetch origin master
```

### 切换分支：`master`

```bash
PS D:\core-master>  git checkout master
```

### 将内容从工作目录添加到暂存区

> 可以将node_modules文件夹删除，防止文件夹太大上传慢

```powershell
PS D:\core-master>  git add .
```

### 显示工作目录和暂存区状态

```powershell
PS D:\core-master>  git status
```

### 将暂存区里的改动内容提交到本地仓库中

```powershell
git commit -m "init"  #-m  备注
```

### 将文件夹推送到gitee仓库

```bash
PS D:\core-master> git push origin master
Enumerating objects: 248, done.
Counting objects: 100% (248/248), done.
Delta compression using up to 8 threads
Compressing objects: 100% (239/239), done.
Writing objects: 100% (244/244), 25.90 MiB | 143.00 KiB/s, done.
Total 244 (delta 0), reused 0 (delta 0), pack-reused 0
remote: Powered by GITEE.COM [1.1.23]
remote: Set trace flag 3f4aa5b2
To https://gitee.com/hj580231/my-blog.git
   d5af885..757c59b  master -> master
```

## 配置Edgeone Page

### 打开edgeone

> 创建项目

![image-20260314210441967](./img/image-20260314210441967.png)

### 导入git仓库

![image-20260314210518108](./img/image-20260314210518108.png)

选择刚才创建的仓库

> 这里没有绑定仓库的先去把仓库绑定好

![image-20260314210545875](./img/image-20260314210545875.png)

### 填写相关信息

> 框架预设：Other
>
> 根目录：/
>
> 输出目录：.vuepress/dist
>
> 构建命令：npm dev build
>
> 安装命令：npm install
>
> **填写完毕，直接点击开始部署**

![image-20260314211934078](./img/image-20260314211934078.png)

### 然后等待部署

![image-20260314211012142](./img/image-20260314211012142.png)

### 部署成功

![image-20260314211615864](./img/image-20260314211615864.png)

### 进行预览

![image-20260314211637733](./img/image-20260314211637733.png)

直接点击链接

![image-20260314211650616](./img/image-20260314211650616.png)

可以看到部署成功并且完美运行

![image-20260314212028335](./img/image-20260314212028335.png)

## 绑定个人域名

### 点击项目预览

![image-20260314212329629](./img/image-20260314212329629.png)

### 点击添加自定义域名

![image-20260314212358595](./img/image-20260314212358595.png)

![image-20260314212349422](./img/image-20260314212349422.png)

输入域名并点击下一步

![image-20260314212426986](./img/image-20260314212426986.png)

### 添加域名解析

![image-20260314212513794](./img/image-20260314212513794.png)



我使用的是阿里云域名，其他的服务商都一样操作

![image-20260314212656325](./img/image-20260314212656325.png)

添加完毕点击验证

![image-20260314212810434](./img/image-20260314212810434.png)

可以看到添加成功，等待部署

![image-20260314212836218](./img/image-20260314212836218.png)

等待部署成功，我们就可以使用自定义域名访问了

![image-20260314213313424](./img/image-20260314213313424.png)

# 温馨提醒

像一些博客的配置直接根据官网的来就好

官方文档https://theme-reco.vuejs.press/docs/theme/home.html

这里提供一个免费制作ico的链接

[制作ico]: https://www.bitbug.net/

后续可能会更新vuepress配置的讲解教程，还请持续关注。
