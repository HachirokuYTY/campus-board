import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import './index.css';
import 'element-plus/dist/index.css';
import './styles/theme.css';

import App from './App.vue';
import router from './router';
import { setupGuard } from './router/guard';
import { setUnauthorizedHandler } from './api/request';
import { useAuthStore } from './stores/auth';
import { hasPerm } from './utils/perm';

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.use(ElementPlus, { locale: zhCn });

setupGuard(router);

setUnauthorizedHandler(() => {
  const auth = useAuthStore();
  auth.reset();
  const current = router.currentRoute.value;
  if (current.path !== '/login') {
    router.replace({ path: '/login', query: { redirect: current.fullPath } });
  }
});

// 按钮级权限：v-perm="'user:export'"
app.directive('perm', {
  mounted(el: HTMLElement, binding) {
    const auth = useAuthStore();
    if (!hasPerm(auth.perms, auth.isSuper, binding.value)) {
      el.style.display = 'none';
    }
  },
});

app.mount('#app');
