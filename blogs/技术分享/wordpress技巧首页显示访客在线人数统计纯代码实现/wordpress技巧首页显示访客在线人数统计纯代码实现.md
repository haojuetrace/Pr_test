---
title: wordpress技巧首页显示访客在线人数统计纯代码实现
date: 2025/3/12
tags:
  - wordpress
categories:
 - 技术分享
---


# wordpress技巧首页显示访客在线人数统计纯代码实现

## 效果图

![image-20231130221342028](./img/image-20231130221342028.png)

## 添加php在线统计代码

代码放置在 **主题目录下：footer.php （放在合适的位置）**

```php
<?php
//****用于统计在线人数和所有访客******
//首先你要有读写文件的权限，首次访问肯不显示，正常情况刷新即可
$online_log = "maplers.dat"; //保存人数的文件到根目录,
$timeout = 30;//30秒内没动作者,认为掉线
$entries = file($online_log);
$temp = array();
for ($i=0;$i<count($entries);$i++){
$entry = explode(",",trim($entries[$i]));
if(($entry[0] != getenv('REMOTE_ADDR')) && ($entry[1] > time())) {
array_push($temp,$entry[0].",".$entry[1]."\n"); //取出其他浏览者的信息,并去掉超时者,保存进$temp
}}
array_push($temp,getenv('REMOTE_ADDR').",".(time() + ($timeout))."\n"); //更新浏览者的时间
$maplers = count($temp); //计算在线人数
$entries = implode("",$temp);
//写入文件
$fp = fopen($online_log,"w");
flock($fp,LOCK_EX); //flock() 不能在NFS以及其他的一些网络文件系统中正常工作
fputs($fp,$entries);
flock($fp,LOCK_UN);
fclose($fp);

@session_start();
$counter = intval(file_get_contents("counter.dat"));
if(!$_SESSION['#'])
{
    $_SESSION['#'] = true;
    $counter++;
    $fp = fopen("counter.dat","w");
    fwrite($fp, $counter);
    fclose($fp);
}
?>
```

![image-20231130221534664](./img/image-20231130221534664.png)

## 最后在网页底部添加显示代码

用于显示在线人数和所有访客

```php
echo '<p>本站总访问量' . "$counter" . '次 | 本站访客数' . "$maplers" . '人</p>';
```

![image-20231130221550294](./img/image-20231130221550294.png)

完成
