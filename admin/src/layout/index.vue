<template>
  <div class="flex h-screen overflow-hidden bg-page">
    <Sidebar />
    <div class="flex min-w-0 flex-1 flex-col">
      <Navbar />
      <TabsBar v-if="app.showTabs" />
      <main class="min-h-0 flex-1 overflow-y-auto">
        <div class="mx-auto w-full max-w-[1440px] p-6">
          <router-view v-slot="{ Component }">
            <transition name="fade-slide" mode="out-in">
              <keep-alive :include="tabs.cacheNames">
                <component :is="Component" :key="route.path" />
              </keep-alive>
            </transition>
          </router-view>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import Sidebar from './Sidebar.vue';
import Navbar from './Navbar.vue';
import TabsBar from './TabsBar.vue';
import { useAppStore } from '@/stores/app';
import { useTabsStore } from '@/stores/tabs';

const route = useRoute();
const app = useAppStore();
const tabs = useTabsStore();
</script>
