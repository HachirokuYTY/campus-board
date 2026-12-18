import request from './request';

export interface MetricCard {
  key: string;
  label: string;
  value: number;
  growth: number | null;
  spark: number[];
  unit: string;
  path: string;
}

export interface OverviewData {
  range: string;
  cards: MetricCard[];
  warning: { visible: boolean; text?: string; suggestion?: string };
  todos: {
    pendingTasks: number;
    pendingVerify: number;
    pendingDisputes: number;
    pendingReports: number;
    pendingWithdraw: number;
  };
}

export interface ActivityItem {
  type: string;
  target_id: number;
  text: string;
  actor: string;
  time: string;
}

export const getOverview = (range: string) =>
  request.get('/dashboard/overview', { params: { range } }) as unknown as Promise<OverviewData>;

export const getTrends = (days = 30) =>
  request.get('/dashboard/trends', { params: { days } }) as unknown as Promise<{
    dates: string[];
    published: number[];
    completed: number[];
  }>;

export const getCategories = () =>
  request.get('/dashboard/categories') as unknown as Promise<{ name: string; value: number }[]>;

export const getHeatmap = () => request.get('/dashboard/heatmap') as unknown as Promise<number[][]>;

export const getCampus = () =>
  request.get('/dashboard/campus') as unknown as Promise<{ name: string; value: number }[]>;

export const getActivities = (limit = 12) =>
  request.get('/dashboard/activities', { params: { limit } }) as unknown as Promise<ActivityItem[]>;
