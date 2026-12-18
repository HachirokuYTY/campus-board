-- 校园委托板数据库结构
CREATE DATABASE IF NOT EXISTS campus_task DEFAULT CHARACTER SET utf8mb4;
USE campus_task;

CREATE TABLE `activity_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id` bigint unsigned NOT NULL COMMENT '用户ID',
  `department` varchar(64) NOT NULL DEFAULT '' COMMENT '院系',
  `action` varchar(32) NOT NULL COMMENT '行为类型',
  `points` int NOT NULL DEFAULT '0' COMMENT '活力值',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '时间',
  PRIMARY KEY (`id`),
  KEY `idx_dept` (`department`),
  KEY `idx_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='活力值记录表';

CREATE TABLE `admin_roles` (
  `code` varchar(32) NOT NULL COMMENT '角色标识',
  `name` varchar(64) NOT NULL COMMENT '角色名称',
  `perms` text NOT NULL COMMENT '权限码 JSON 数组',
  `is_super` tinyint NOT NULL DEFAULT '0' COMMENT '是否超管',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='后台角色';

CREATE TABLE `admins` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `account` varchar(64) NOT NULL COMMENT '登录账号',
  `password_hash` varchar(255) NOT NULL COMMENT 'scrypt 哈希',
  `password_salt` varchar(64) NOT NULL COMMENT '盐',
  `name` varchar(64) NOT NULL DEFAULT '' COMMENT '姓名',
  `role_code` varchar(32) NOT NULL DEFAULT 'ops' COMMENT '角色标识',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '1正常 0停用',
  `last_login_at` datetime DEFAULT NULL,
  `last_login_ip` varchar(64) NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_admin_account` (`account`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='后台管理员';

CREATE TABLE `badges` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT '勋章ID',
  `name` varchar(64) NOT NULL COMMENT '勋章名称',
  `icon` varchar(64) NOT NULL DEFAULT '' COMMENT '图标',
  `description` varchar(255) NOT NULL DEFAULT '' COMMENT '描述',
  `condition_type` varchar(32) NOT NULL COMMENT '条件类型',
  `condition_value` int NOT NULL DEFAULT '1' COMMENT '条件阈值',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='勋章定义表';

CREATE TABLE `balance_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '流水ID',
  `user_id` bigint unsigned NOT NULL COMMENT '用户ID',
  `type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '类型 recharge/freeze/settle/refund/withdraw/arbitrate',
  `amount` decimal(10,2) NOT NULL COMMENT '变动金额，正=入账，负=出账',
  `balance_after` decimal(10,2) NOT NULL COMMENT '变动后余额',
  `ref_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '关联单据类型 task/order/withdrawal',
  `ref_id` bigint unsigned NOT NULL DEFAULT '0' COMMENT '关联单据ID',
  `remark` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '备注',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_user_time` (`user_id`,`created_at`),
  KEY `idx_type` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='余额流水表';

CREATE TABLE `chat` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '消息ID',
  `task_id` bigint unsigned DEFAULT NULL COMMENT '所属任务(物品咨询时为空)',
  `item_id` bigint unsigned DEFAULT NULL COMMENT '关联闲置物品ID',
  `from_user` bigint unsigned NOT NULL COMMENT '发送者',
  `to_user` bigint unsigned NOT NULL COMMENT '接收者',
  `content` text NOT NULL COMMENT '消息内容',
  `type` tinyint NOT NULL DEFAULT '0' COMMENT '0文本1图片',
  `is_read` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否已读',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_task` (`task_id`),
  KEY `idx_from` (`from_user`),
  KEY `idx_to` (`to_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='聊天消息表';

CREATE TABLE `contents` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `type` varchar(16) NOT NULL DEFAULT 'notice' COMMENT 'banner/notice',
  `title` varchar(128) NOT NULL DEFAULT '',
  `cover` varchar(512) NOT NULL DEFAULT '',
  `link` varchar(512) NOT NULL DEFAULT '',
  `content` text,
  `sort` int NOT NULL DEFAULT '0',
  `status` tinyint NOT NULL DEFAULT '0' COMMENT '0草稿 1已发布 2已下线',
  `start_at` datetime DEFAULT NULL,
  `end_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_type_status` (`type`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='内容运营：轮播图/公告';

CREATE TABLE `disputes` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `task_id` bigint unsigned NOT NULL,
  `publisher_id` bigint unsigned NOT NULL,
  `receiver_id` bigint unsigned NOT NULL,
  `focus` varchar(64) NOT NULL DEFAULT '' COMMENT '争议焦点',
  `publisher_statement` text COMMENT '发布者陈述',
  `receiver_statement` text COMMENT '接单人陈述',
  `publisher_proof` varchar(2048) NOT NULL DEFAULT '' COMMENT '发布者凭证图',
  `receiver_proof` varchar(2048) NOT NULL DEFAULT '' COMMENT '接单人凭证图',
  `status` tinyint NOT NULL DEFAULT '0' COMMENT '0待仲裁 1处理中 2已判责',
  `verdict` text COMMENT '判责结果 JSON',
  `verdict_reason` varchar(500) NOT NULL DEFAULT '',
  `amount_settled` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT '结算给接单人金额',
  `amount_refunded` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT '退款给发布者金额',
  `handler_id` bigint unsigned DEFAULT NULL,
  `handled_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ds_status` (`status`),
  KEY `idx_ds_task` (`task_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='任务纠纷';

CREATE TABLE `item_favorites` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id` bigint unsigned NOT NULL COMMENT '用户ID',
  `item_id` bigint unsigned NOT NULL COMMENT '物品ID',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '收藏时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_item` (`user_id`,`item_id`),
  KEY `idx_item` (`item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='闲置收藏表';

CREATE TABLE `items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '物品ID',
  `user_id` bigint unsigned NOT NULL COMMENT '卖家ID',
  `title` varchar(128) NOT NULL COMMENT '物品名称',
  `description` text NOT NULL COMMENT '描述',
  `price` decimal(10,2) NOT NULL COMMENT '定价',
  `category` varchar(32) NOT NULL DEFAULT '' COMMENT '分类',
  `condition_level` tinyint NOT NULL DEFAULT '3' COMMENT '成色1全新2几乎全新3轻微使用4明显使用',
  `condition_custom` varchar(32) NOT NULL DEFAULT '' COMMENT '自定义成色(condition_level=0时使用)',
  `images` varchar(2048) NOT NULL DEFAULT '' COMMENT '图片URL逗号分隔',
  `status` tinyint NOT NULL DEFAULT '0' COMMENT '0在售1已售出2已下架',
  `views` int unsigned NOT NULL DEFAULT '0' COMMENT '浏览数',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发布时间',
  `original_price` decimal(10,2) DEFAULT NULL COMMENT '原价，用于划线对比',
  `offline_reason` varchar(255) NOT NULL DEFAULT '',
  `offline_by` bigint unsigned DEFAULT NULL,
  `offline_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_category` (`category`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='闲置物品表';

CREATE TABLE `member_levels` (
  `level` tinyint NOT NULL,
  `name` varchar(32) NOT NULL DEFAULT '',
  `min_growth` int NOT NULL DEFAULT '0',
  `discount` decimal(4,2) NOT NULL DEFAULT '1.00',
  `icon` varchar(16) NOT NULL DEFAULT '',
  `perks` json DEFAULT NULL,
  `status` tinyint NOT NULL DEFAULT '1',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`level`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='会员等级配置';

CREATE TABLE `notifications` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '通知ID',
  `user_id` bigint unsigned NOT NULL COMMENT '接收者',
  `title` varchar(128) NOT NULL DEFAULT '' COMMENT '标题',
  `content` varchar(500) NOT NULL DEFAULT '' COMMENT '内容',
  `type` varchar(32) NOT NULL DEFAULT '' COMMENT '类型',
  `is_read` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否已读',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '时间',
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='通知表';

CREATE TABLE `operation_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `admin_id` bigint unsigned DEFAULT NULL,
  `admin_name` varchar(64) NOT NULL DEFAULT '',
  `module` varchar(32) NOT NULL DEFAULT '' COMMENT '模块',
  `action` varchar(64) NOT NULL DEFAULT '' COMMENT '动作',
  `target_type` varchar(32) NOT NULL DEFAULT '' COMMENT '对象类型',
  `target_id` varchar(64) NOT NULL DEFAULT '' COMMENT '对象ID',
  `before_json` text COMMENT '变更前',
  `after_json` text COMMENT '变更后',
  `amount` decimal(12,2) NOT NULL DEFAULT '0.00' COMMENT '涉及金额',
  `reason` varchar(500) NOT NULL DEFAULT '',
  `ip` varchar(64) NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ol_module` (`module`),
  KEY `idx_ol_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='后台操作日志';

CREATE TABLE `orders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '订单ID',
  `order_no` varchar(64) NOT NULL COMMENT '订单号',
  `task_id` bigint unsigned NOT NULL COMMENT '关联任务',
  `publisher_id` bigint unsigned NOT NULL COMMENT '付款方(发布者)',
  `receiver_id` bigint unsigned NOT NULL DEFAULT '0' COMMENT '收款方(接单者,接单后更新)',
  `amount` decimal(10,2) NOT NULL COMMENT '托管金额',
  `status` tinyint NOT NULL DEFAULT '0' COMMENT '0托管中1已结算2已退款',
  `paid_at` datetime DEFAULT NULL COMMENT '付款时间',
  `settled_at` datetime DEFAULT NULL COMMENT '结算时间',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_order_no` (`order_no`),
  KEY `idx_task` (`task_id`),
  KEY `idx_publisher` (`publisher_id`),
  KEY `idx_receiver` (`receiver_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='资金托管订单表';

CREATE TABLE `reports` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `target_type` varchar(16) NOT NULL DEFAULT 'task' COMMENT 'task/item/chat/user',
  `target_id` bigint unsigned NOT NULL DEFAULT '0',
  `reporter_id` bigint unsigned NOT NULL DEFAULT '0',
  `type` varchar(16) NOT NULL DEFAULT 'content' COMMENT 'content/fraud/harass/safety',
  `content_snapshot` varchar(1000) NOT NULL DEFAULT '',
  `status` tinyint NOT NULL DEFAULT '0' COMMENT '0待受理1处理中2已办结3驳回',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `handler_id` bigint unsigned DEFAULT NULL,
  `handled_at` datetime DEFAULT NULL,
  `result` varchar(64) NOT NULL DEFAULT '',
  `penalty` varchar(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_rp_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='举报';

CREATE TABLE `reviews` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '评价ID',
  `task_id` bigint unsigned NOT NULL COMMENT '关联任务',
  `reviewer_id` bigint unsigned NOT NULL COMMENT '评价人',
  `reviewee_id` bigint unsigned NOT NULL COMMENT '被评价人',
  `rating` tinyint NOT NULL DEFAULT '5' COMMENT '评分1-5星',
  `content` varchar(500) NOT NULL DEFAULT '' COMMENT '评价内容',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_task_reviewer` (`task_id`,`reviewer_id`),
  KEY `idx_reviewee` (`reviewee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评价表';

CREATE TABLE `stories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '故事ID',
  `user_id` bigint unsigned NOT NULL COMMENT '作者ID',
  `title` varchar(128) NOT NULL COMMENT '标题',
  `content` text NOT NULL COMMENT '内容',
  `images` varchar(1024) NOT NULL DEFAULT '' COMMENT '图片URL',
  `likes` int unsigned NOT NULL DEFAULT '0' COMMENT '点赞数',
  `views` int unsigned NOT NULL DEFAULT '0' COMMENT '浏览数',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发布时间',
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='故事墙表';

CREATE TABLE `story_comments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '评论ID',
  `story_id` bigint unsigned NOT NULL COMMENT '所属故事',
  `user_id` bigint unsigned NOT NULL COMMENT '评论者',
  `content` varchar(500) NOT NULL COMMENT '评论内容',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
  PRIMARY KEY (`id`),
  KEY `idx_story` (`story_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='故事评论表';

CREATE TABLE `system_configs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `cfg_key` varchar(64) NOT NULL,
  `cfg_group` varchar(32) NOT NULL DEFAULT 'basic',
  `label` varchar(64) NOT NULL DEFAULT '',
  `value` text,
  `type` varchar(16) NOT NULL DEFAULT 'text' COMMENT 'text/number/switch/textarea',
  `remark` varchar(255) NOT NULL DEFAULT '',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cfg_key` (`cfg_key`),
  KEY `idx_group` (`cfg_group`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统参数';

CREATE TABLE `tasks` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '任务ID',
  `publisher_id` bigint unsigned NOT NULL COMMENT '发布者ID',
  `receiver_id` bigint unsigned DEFAULT NULL COMMENT '接单者ID',
  `title` varchar(128) NOT NULL COMMENT '标题',
  `description` text NOT NULL COMMENT '描述',
  `budget` decimal(10,2) NOT NULL COMMENT '预算/赏金',
  `tags` varchar(255) NOT NULL DEFAULT '' COMMENT '标签,英文逗号分隔',
  `location` varchar(128) NOT NULL DEFAULT '' COMMENT '交接地点',
  `status` tinyint NOT NULL DEFAULT '0' COMMENT '0待接单1已接单2进行中3待验收4已完成5已取消',
  `review_status` tinyint NOT NULL DEFAULT '0' COMMENT '审核状态0待审核1通过2驳回',
  `finished_at` datetime DEFAULT NULL COMMENT '完成时间',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deadline` datetime DEFAULT NULL COMMENT '截止时间',
  `is_urgent` tinyint NOT NULL DEFAULT '0' COMMENT '是否急单 1是',
  `lng` decimal(10,6) DEFAULT NULL COMMENT '交接点经度',
  `lat` decimal(10,6) DEFAULT NULL COMMENT '交接点纬度',
  `review_reason` varchar(255) NOT NULL DEFAULT '' COMMENT '审核驳回原因',
  `reviewer_id` bigint unsigned DEFAULT NULL COMMENT '审核人',
  `reviewed_at` datetime DEFAULT NULL COMMENT '审核时间',
  `images` varchar(2048) NOT NULL DEFAULT '' COMMENT '任务附件图片',
  PRIMARY KEY (`id`),
  KEY `idx_publisher` (`publisher_id`),
  KEY `idx_receiver` (`receiver_id`),
  KEY `idx_status` (`status`),
  KEY `idx_review_status` (`review_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='委托任务表';

CREATE TABLE `user_badges` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id` bigint unsigned NOT NULL COMMENT '用户ID',
  `badge_id` int unsigned NOT NULL COMMENT '勋章ID',
  `earned_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '获得时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_badge` (`user_id`,`badge_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户勋章表';

CREATE TABLE `user_name_history` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id` bigint unsigned NOT NULL COMMENT '用户ID',
  `old_nickname` varchar(64) NOT NULL DEFAULT '' COMMENT '旧用户名',
  `new_nickname` varchar(64) NOT NULL DEFAULT '' COMMENT '新用户名',
  `changed_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '修改时间',
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户名修改历史表';

CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `openid` varchar(64) NOT NULL COMMENT '微信openid',
  `nickname` varchar(64) NOT NULL DEFAULT '' COMMENT '昵称',
  `avatar` varchar(512) NOT NULL DEFAULT '' COMMENT '头像URL',
  `real_name` varchar(64) NOT NULL DEFAULT '' COMMENT '真实姓名',
  `student_no` varchar(32) NOT NULL DEFAULT '' COMMENT '学号',
  `school` varchar(64) NOT NULL DEFAULT '' COMMENT '学校',
  `department` varchar(64) NOT NULL DEFAULT '' COMMENT '院系',
  `verified` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否实名认证 0否1是',
  `balance` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT '账户余额(托管资金)',
  `rating` decimal(3,2) NOT NULL DEFAULT '5.00' COMMENT '平均评分',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `growth` int NOT NULL DEFAULT '0' COMMENT '成长值/活力值',
  `member_level` tinyint NOT NULL DEFAULT '0' COMMENT '会员等级0普通1银牌2金牌',
  `role` tinyint NOT NULL DEFAULT '0' COMMENT '角色0普通1管理员',
  `ban_until` datetime DEFAULT NULL COMMENT '封禁截止时间',
  `signature` varchar(120) NOT NULL DEFAULT '' COMMENT '个性签名',
  `credit_score` int NOT NULL DEFAULT '100' COMMENT '信用分',
  `phone` varchar(20) NOT NULL DEFAULT '' COMMENT '手机号',
  `campus` varchar(32) NOT NULL DEFAULT '主校区' COMMENT '校区',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_openid` (`openid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户表';

CREATE TABLE `verification_requests` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `real_name` varchar(64) NOT NULL DEFAULT '',
  `student_no` varchar(32) NOT NULL DEFAULT '',
  `school` varchar(64) NOT NULL DEFAULT '',
  `campus` varchar(32) NOT NULL DEFAULT '主校区',
  `department` varchar(64) NOT NULL DEFAULT '',
  `card_images` varchar(2048) NOT NULL DEFAULT '' COMMENT '学生证/校园卡图片,逗号分隔',
  `status` tinyint NOT NULL DEFAULT '0' COMMENT '0待审 1通过 2驳回',
  `reason` varchar(255) NOT NULL DEFAULT '' COMMENT '驳回原因',
  `reviewer_id` bigint unsigned DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `submitted_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_vr_status` (`status`),
  KEY `idx_vr_user` (`user_id`),
  KEY `idx_vr_submitted` (`submitted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='学生认证申请';

CREATE TABLE `withdrawals` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `fee` decimal(10,2) NOT NULL DEFAULT '0.00',
  `channel` varchar(16) NOT NULL DEFAULT 'wechat' COMMENT 'wechat/alipay',
  `account_name` varchar(32) NOT NULL DEFAULT '',
  `account_no` varchar(64) NOT NULL DEFAULT '',
  `status` tinyint NOT NULL DEFAULT '0' COMMENT '0待审核 1已打款 2已驳回',
  `reason` varchar(255) NOT NULL DEFAULT '',
  `reviewer_id` bigint unsigned DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_status_created` (`status`,`created_at`),
  KEY `idx_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='提现申请';\
