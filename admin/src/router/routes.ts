import type { RouteRecordRaw } from 'vue-router';

export interface MenuItem {
  path: string;
  title: string;
  perm: string;
  icon: string;
  building?: boolean;
}

export interface MenuGroup {
  title: string;
  items: MenuItem[];
}

export const MENU_GROUPS: MenuGroup[] = [
  {
    title: '概览',
    items: [{ path: '/dashboard', title: '数据看板', perm: 'dashboard:view', icon: 'LayoutDashboard' }],
  },
  {
    title: '业务管理',
    items: [
      { path: '/task', title: '任务管理', perm: 'task:view', icon: 'ClipboardList' },
      { path: '/task/review', title: '任务审核', perm: 'task:review', icon: 'ShieldCheck' },
      { path: '/task/arbitration', title: '纠纷仲裁', perm: 'dispute:view', icon: 'Scale' },
      { path: '/item', title: '闲置市场', perm: 'item:view', icon: 'Store' },
    ],
  },
  {
    title: '用户与风控',
    items: [
      { path: '/user', title: '用户管理', perm: 'user:view', icon: 'Users' },
      { path: '/verify', title: '认证审核', perm: 'verify:view', icon: 'BadgeCheck' },
      { path: '/report', title: '举报工单', perm: 'report:view', icon: 'Flag' },
    ],
  },
  {
    title: '运营',
    items: [
      { path: '/ops/content', title: '内容运营', perm: 'ops:view', icon: 'Sparkles' },
      { path: '/ops/member', title: '成长会员', perm: 'member:view', icon: 'Crown' },
    ],
  },
  {
    title: '系统',
    items: [
      { path: '/system/admin', title: '管理员管理', perm: 'system:admin', icon: 'UserCog' },
      { path: '/system/role', title: '角色权限', perm: 'system:role', icon: 'KeyRound' },
      { path: '/system/log', title: '操作日志', perm: 'system:log', icon: 'ScrollText' },
      { path: '/system/config', title: '参数配置', perm: 'system:config', icon: 'Settings2' },
    ],
  },
];

const Layout = () => import('@/layout/index.vue');

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/error/403.vue'),
    meta: { title: '无权限', public: true },
  },
  {
    path: '/',
    component: Layout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '数据看板', perm: 'dashboard:view', cacheName: 'DashboardView', group: '概览' },
      },
      {
        path: 'task',
        name: 'TaskList',
        component: () => import('@/views/task/index.vue'),
        meta: { title: '任务管理', perm: 'task:view', cacheName: 'TaskListView', group: '业务管理' },
      },
      {
        path: 'task/review',
        name: 'TaskReview',
        component: () => import('@/views/task/Review.vue'),
        meta: { title: '任务审核', perm: 'task:review', cacheName: 'TaskReviewView', group: '业务管理' },
      },
      {
        path: 'task/arbitration',
        name: 'Arbitration',
        component: () => import('@/views/task/Arbitration.vue'),
        meta: { title: '纠纷仲裁', perm: 'dispute:view', cacheName: 'ArbitrationView', group: '业务管理' },
      },
      {
        path: 'item',
        name: 'ItemList',
        component: () => import('@/views/item/index.vue'),
        meta: { title: '闲置市场', perm: 'item:view', cacheName: 'ItemListView', group: '业务管理' },
      },
      {
        path: 'user',
        name: 'UserList',
        component: () => import('@/views/user/index.vue'),
        meta: { title: '用户管理', perm: 'user:view', cacheName: 'UserListView', group: '用户与风控' },
      },
      {
        path: 'verify',
        name: 'VerifyDesk',
        component: () => import('@/views/verify/index.vue'),
        meta: { title: '认证审核', perm: 'verify:view', cacheName: 'VerifyDeskView', group: '用户与风控' },
      },
      {
        path: 'report',
        name: 'ReportList',
        component: () => import('@/views/report/index.vue'),
        meta: { title: '举报工单', perm: 'report:view', cacheName: 'ReportListView', group: '用户与风控' },
      },
      {
        path: 'ops/content',
        name: 'OpsContent',
        component: () => import('@/views/ops/content.vue'),
        meta: { title: '内容运营', perm: 'ops:view', cacheName: 'OpsContentView', group: '运营' },
      },
      {
        path: 'ops/member',
        name: 'OpsMember',
        component: () => import('@/views/ops/member.vue'),
        meta: { title: '成长会员', perm: 'member:view', cacheName: 'OpsMemberView', group: '运营' },
      },
      {
        path: 'system/admin',
        name: 'SystemAdmin',
        component: () => import('@/views/system/admin.vue'),
        meta: { title: '管理员管理', perm: 'system:admin', cacheName: 'SystemAdminView', group: '系统' },
      },
      {
        path: 'system/role',
        name: 'SystemRole',
        component: () => import('@/views/system/role.vue'),
        meta: { title: '角色权限', perm: 'system:role', cacheName: 'SystemRoleView', group: '系统' },
      },
      {
        path: 'system/log',
        name: 'SystemLog',
        component: () => import('@/views/system/log.vue'),
        meta: { title: '操作日志', perm: 'system:log', cacheName: 'SystemLogView', group: '系统' },
      },
      {
        path: 'system/config',
        name: 'SystemConfig',
        component: () => import('@/views/system/config.vue'),
        meta: { title: '参数配置', perm: 'system:config', cacheName: 'SystemConfigView', group: '系统' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/error/404.vue'),
    meta: { title: '页面不存在', public: true },
  },
];

/** 根据路径找到所属菜单分组（面包屑用） */
export function findMenuByPath(path: string) {
  for (const group of MENU_GROUPS) {
    const item = group.items.find((menu) => menu.path === path);
    if (item) return { group: group.title, item };
  }
  return null;
}
