---
title: wordpress网站优化 加载仅需0.1秒
date: 2025/3/11
tags:
  - wordpress
  - 优化
  - linux
  - CDN
categories:
 - 技术分享
---
# wordpress网站优化 加载仅需0.1秒

## 启用redis缓存

### 使用宝塔面板安装redis

进入软件商店搜索redis安装

> 我这里已经安装好了，就不重新安装了

![image-20231201182522359](./img/image-20231201182522359.png)

进入redis设置开启AOF持久化

![image-20231201182654675](./img/image-20231201182654675.png)

### PHP安装redis插件

软件商店找到对应使用的php版本

![image-20231201182900821](./img/image-20231201182900821.png)

进入设置

![image-20231201182943244](./img/image-20231201182943244.png)

### wordpress配置Redis Object Cache插件

进入wordpress后台点击插件并点击添加新插件

![image-20231201183218353](./img/image-20231201183218353.png)

搜redis即可看到Redis Object Cache插件，安装并启用

![image-20231201183258462](./img/image-20231201183258462.png)

点击设置进行配置

![image-20231201183344301](./img/image-20231201183344301.png)

点击启动对象缓存

![image-20231201183418283](./img/image-20231201183418283.png)

显示如下就是连接成功

![image-20231201183449109](./img/image-20231201183449109.png)

查看HIT命中率

![image-20231201183816521](./img/image-20231201183816521.png)

## 配合其他静态页面生成插件

### **WP Fastest Cache**插件

安装并启用wp fastest cache插件

![image-20231201183945669](./img/image-20231201183945669.png)

点击设置wp fastest cache插件

![image-20231201184027077](./img/image-20231201184027077.png)

修改相应的配置

> 如下图配置只是给个参考，可根据自身进行修改

![image-20231201184057072](./img/image-20231201184057072.png)

### WP Super Cache

点击设置超级缓存（WP Super Cache）

![image-20231201184526629](./img/image-20231201184526629.png)

启动缓存功能

![image-20231201184552209](./img/image-20231201184552209.png)

修改相应配置

![image-20231201184643192](./img/image-20231201184643192.png)

![image-20231201184651843](./img/image-20231201184651843.png)

修改完点击更新

![image-20231201184708534](./img/image-20231201184708534.png)

## CDN加速配置

此CDN配置都是基于https://blog.tanglu.me/blogcdn/提供的免费CDN，如需使用阿里云或者腾讯云CDN，都是类似配置。

### 登录到blogcdn后台

![image-20231202170226257](./img/image-20231202170226257.png)

### 添加线路套餐

点击套餐管理->购买套餐

![image-20231202170347186](./img/image-20231202170347186.png)

可以看到很多线路

> 国内的网站推荐使用`香港低延迟优化`套餐，其他线路自行测试

![image-20231202170416588](./img/image-20231202170416588.png)

点击购买

> 选择季度付，并点击购买

![image-20231202170531546](./img/image-20231202170531546.png)

### 添加网站证书

> 如果没有ssl证书，跳过此步骤

点击网站管理->证书管理->我的证书

![image-20231202170820932](./img/image-20231202170820932.png)

点击新增

![image-20231202170912478](./img/image-20231202170912478.png)

输入相关信息

![image-20231202171028723](./img/image-20231202171028723.png)

### 添加网站

点击网站管理->我的网站

![image-20231202171125739](./img/image-20231202171125739.png)

新增

![image-20231202171241580](./img/image-20231202171241580.png)

填写相应信息

> 源地址通常是服务器ip地址，也可以是一个域名

![image-20231202171326769](./img/image-20231202171326769.png)

新增后会提供一个CNAME

![image-20231202171539864](./img/image-20231202171539864.png)

配置域名解析，将域名解析到cname

> 此域名是新增网站是填写的域名
>
> 进入到域名解析页面添加记录

![image-20231202171958323](./img/image-20231202171958323.png)

开启https

> 没有ssl证书的使用http就好了

![image-20231202172132759](./img/image-20231202172132759.png)

### 修改缓存配置

切换到缓存配置

![image-20231202172253731](./img/image-20231202172253731.png)

新增如下缓存规则

> 后缀名：jpg|webp|png|ico|js|xml|jpeg|css
>
> 动态内容无需缓存，所以我对 wp-admin 目录缓存时间设置为 0。
>
> 控制台配置的缓存时间并不是绝对时间，假设你的 js 缓存时间是 3 个月，但是你的站点访问量非常少，cdn 会提前将内容过期，直到下次重新访问，缓存才会重新生效
>
> 此缓存规则只是针对我博客进行添加的，你可以根据自己站点进行相应修改.

![image-20231202172412596](./img/image-20231202172412596.png)

### 修改高级配置	

切换到高级配置页面

![image-20231202172524318](./img/image-20231202172524318.png)

添加源站请求头

> - Pragma: no-cache
>
> - Cache-Control: no-cache
> - Cache-Control: no-store
> - Cache-Control: max-age=0
>
> 源站如果有这4个响应头部，CDN不缓存。

![image-20231202203752579](./img/image-20231202203752579.png)

### 配置wordpress

修改wordpress源文件，避免无法查看评论真实IP的情况

```php
if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', __DIR__ . '/' );
}
if( !empty($_SERVER['HTTP_X_FORWARDED_FOR']) ) {
$get_HTTP_X_FORWARDED_FOR = explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']);
$_SERVER['REMOTE_ADDR'] = trim($get_HTTP_X_FORWARDED_FOR[0]);
}
```

![image-20231202173202807](./img/image-20231202173202807.png)

至此配置完成
