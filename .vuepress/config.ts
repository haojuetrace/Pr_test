import { defineUserConfig } from "vuepress";
import recoTheme from "vuepress-theme-reco";
import { viteBundler } from '@vuepress/bundler-vite'
import { webpackBundler } from '@vuepress/bundler-webpack'


export default defineUserConfig({
  title: "HaoJueTrace",
  description: "这是一个分享博客",
  bundler: viteBundler(),
  // bundler: webpackBundler(),
  theme: recoTheme({
    logo: "/logo.png",
    author: "HaoJueTrace",
    authorAvatar: "/logo.png",
    docsRepo: "http://www.haojt.cn",
    docsBranch: "main",
    docsDir: "./docs",
    lastUpdatedText: "",
    // series 为原 sidebar
    series: {
      "/docs/theme-reco/": [
        {
          text: "module one",
          children: ["home", "theme"],
        },
        {
          text: "module two",
          children: ["api", "plugin"],
        },
      ],
    },
    navbar: [
      { text: "首页", link: "/" },
      { text: "分类", link: "/categories/jishufenxiang/1.html" },
      { text: "标签", link: "/tags/linux/1.html" },
      { text: "个人主页", link: "http://www.haojt.cn" },
      // {
      //   text: "个人主页",
      //   children: [
      //     { text: "vuepress-reco", link: "/docs/theme-reco/theme" },
      //     { text: "vuepress-theme-reco", link: "/blogs/other/guide" },
      //   ],
      // },
    ],
    //bulletin: {
    //  body: [
    //  {
    //    type: "text",
    //    content: `我是一个热爱分享的人`,
    //     style: "font-size: 12px;",
     //   },
    //    {
     //     type: "hr",
     //   },
      //  {
      //    type: "title",
      //    content: "QQ 群",
     //   },
     //   {
      //    type: "text",
      //    content: `
      //    <ul>
      //      <li>QQ群1：1037296104</li>
       //     <li>QQ群2：1061561395</li>
      //      <li>QQ群3：962687802</li>
      //    </ul>`,
       //   style: "font-size: 12px;",
       // },
       // {
       //   type: "hr",
      //  },
       // {
       //   type: "title",
       //   content: "GitHub",
      //  },
      //  {
      //    type: "text",
      //    content: `
      //    <ul>
      //      <li><a href="https://github.com/vuepress-reco/vuepress-theme-reco-next/issues">Issues<a/></li>
       //     <li><a href="https://github.com/vuepress-reco/vuepress-theme-reco-next/discussions/1">Discussions<a/></li>
       //   </ul>`,
       //   style: "font-size: 12px;",
      //  },
       // {
       //   type: "hr",
      //  },
      //  {
       //   type: "buttongroup",
       //   children: [
       //     {
        //      text: "打赏",
        //      link: "/docs/others/donate.html",
        //    },
        //  ],
      //  },
     // ],
   // },
    // commentConfig: {
    //   type: 'valine',
    //   // options 与 1.x 的 valineConfig 配置一致
    //   options: {
    //     // appId: 'xxx',
    //     // appKey: 'xxx',
    //     // placeholder: '填写邮箱可以收到回复提醒哦！',
    //     // verify: true, // 验证码服务
    //     // notify: true,
    //     // recordIP: true,
    //     // hideComments: true // 隐藏评论
    //   },
    // },
  }),
  // debug: true,
});
