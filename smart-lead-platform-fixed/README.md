# LeadVault 智能客户资料库（静态可部署版）

这个版本已经改成 **纯静态 HTML / CSS / JavaScript**。

## 你可以直接做的事

1. 把整个 folder 上传到 GitHub
2. 去 Vercel 导入这个 repo
3. Framework Preset 选 `Other`
4. Build Command 留空
5. Output Directory 留 `.` 或留空
6. Deploy

## 这个版本的特点

- 不需要 `npm install`
- 不需要 `npm run build`
- 不会再卡在 Vercel 的依赖安装或 Vite build
- 资料会自动保存在浏览器 localStorage
- 可新增、筛选、更新状态、删除、导出 CSV、导出/导入 JSON

## 文件说明

- `index.html`：主页面
- `style.css`：样式
- `script.js`：系统逻辑
- `vercel.json`：Vercel 配置

