# 校园委托板

微信原生小程序、Express API、MySQL 和 Vue 管理后台。小程序包含校园委托、闲置发布、聊天、评价和故事墙。委托使用站内互助积分。新用户获得 100 积分，发布后冻结，验收后发给接单人。积分无现金价值。闲置价格供买卖双方参考，应用内没有收款或提现接口。

## 目录

| 目录 | 内容 |
| --- | --- |
| `miniprogram/` | 小程序页面和资源 |
| `server/` | API、数据库初始化和管理员创建脚本 |
| `admin/` | 网页管理后台 |
| `deploy/` | HTTPS 反向代理和服务管理示例 |

## 本地检查

使用 Node.js 24 和 MySQL 8.4。在项目根目录运行以下命令。

```sh
npm ci
npm run check
npm --prefix server ci
npm --prefix admin ci
npm --prefix admin run build
```

如需边开发边查看管理后台，可运行 `npm --prefix admin run dev -- --host 127.0.0.1`。开发服务器把接口请求代理到本机 3000 端口。

## 准备部署

1. 在新库上按顺序执行 `server/sql/00-schema.sql` 和 `server/sql/01-defaults.sql`。脚本默认创建 `campus_task`。使用其他库名时，同步修改两份 SQL 文件内的库名及服务端 `DB_NAME`。
2. 创建专用 MySQL 运行账号，授予该库的 `SELECT, INSERT, UPDATE, DELETE` 权限。使用普通系统账号运行 API。
3. 复制 `server/.env.example` 为 `server/.env`，填写数据库连接、自己的微信小程序 AppID 和 AppSecret、服务域名及随机 JWT 密钥。用 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` 生成 JWT 密钥。
4. 在服务端设置一次性的 `ADMIN_INITIAL_PASSWORD` 环境变量，在 `server` 中运行 `npm run create-admin -- YOUR_ACCOUNT`。成功后清除该环境变量。管理员账号由部署者创建，数据库初始化时没有预置账号。
5. 从 `server` 目录运行 `npm start`。把构建后的 `admin/dist` 部署到 HTTPS 站点，将 `/api/*`、`/uploads/*` 和 `/healthz` 反代到后端。按实际路径调整 [反向代理示例](deploy/Caddyfile.example) 和 [API 服务示例](deploy/campus-board.service.example)。确认 `/healthz` 返回 `code: 0` 后再做真机测试。备份业务数据库和上传目录。

`TRUST_LOCAL_PROXY=1` 对应同一台主机的反代。部署环境保存 AppSecret、JWT 密钥、数据库凭据、业务数据和上传图片。数据库和 Node 使用回环或私网地址。

## 微信发布

- 在微信开发者工具导入项目根目录，选用你有权限的小程序 AppID。将 `miniprogram/utils/config.ts` 的 `API_ORIGIN` 配为 HTTPS API 域名。
- 在微信公众平台添加 request 与 uploadFile 合法域名，根据实际功能填写隐私保护指引。选择适合委托、闲置和互动功能的主体与类目，按平台要求提供资质、备案信息及内容审核方案。
- 用真机检查微信登录、上传、任务发布和管理员审核、接单、验收、聊天与闲置流程。通过审核并发布后，对外提供正式入口。
- GitHub 托管源代码。微信公众平台管理小程序版本，你的线上服务器运行 API 和数据库。

## 上传到 GitHub

在你的 GitHub 账户下创建一个空仓库，然后在这个目录运行以下命令。

```sh
git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPOSITORY.git
git push -u origin main
```

公开源码前，确认课程项目的协作者已经同意，并由项目所有者决定开源授权。
