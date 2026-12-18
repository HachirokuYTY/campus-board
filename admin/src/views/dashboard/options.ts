import { AXIS_STYLE, CHART_PALETTE } from '@/utils/charts';

export function trendOption(data: { dates: string[]; published: number[]; completed: number[] }) {
  return {
    color: ['#FF7A45', '#4EA8DE'],
    grid: { left: 4, right: 12, top: 38, bottom: 4, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#fff',
      borderColor: '#EDEDED',
      textStyle: { color: '#1F2329', fontSize: 12 },
      axisPointer: { type: 'line', lineStyle: { color: '#FFCDB8', type: 'dashed' } },
    },
    legend: {
      right: 0,
      top: 0,
      icon: 'roundRect',
      itemWidth: 8,
      itemHeight: 8,
      itemGap: 16,
      textStyle: { color: '#646A73', fontSize: 11 },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.dates,
      ...AXIS_STYLE,
      splitLine: { show: false },
      axisLabel: { color: '#8F959E', fontSize: 10.5, interval: Math.ceil(data.dates.length / 8) },
    },
    yAxis: { type: 'value', minInterval: 1, ...AXIS_STYLE, axisLine: { show: false } },
    series: [
      {
        name: '发布量',
        type: 'line',
        smooth: 0.35,
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: false,
        lineStyle: { width: 2.4 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(255,122,69,.20)' },
              { offset: 1, color: 'rgba(255,122,69,0)' },
            ],
          },
        },
        data: data.published,
      },
      {
        name: '完成量',
        type: 'line',
        smooth: 0.35,
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: false,
        lineStyle: { width: 2.2 },
        data: data.completed,
      },
    ],
  };
}

export function categoryOption(list: { name: string; value: number }[]) {
  return {
    color: CHART_PALETTE,
    tooltip: { trigger: 'item', formatter: '{b}：{c} 单（{d}%）' },
    legend: {
      orient: 'vertical',
      right: 4,
      top: 'center',
      icon: 'circle',
      itemWidth: 7,
      itemHeight: 7,
      itemGap: 10,
      textStyle: { color: '#646A73', fontSize: 11 },
      formatter: (name: string) => (name.length > 6 ? `${name.slice(0, 6)}…` : name),
    },
    series: [
      {
        type: 'pie',
        radius: ['48%', '72%'],
        center: ['32%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: '#fff', borderWidth: 3, borderRadius: 6 },
        label: { show: false },
        emphasis: { scale: true, scaleSize: 6 },
        data: list,
      },
    ],
  };
}

const WEEK = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export function heatmapOption(matrix: number[][]) {
  const max = Math.max(1, ...matrix.map((m) => Number(m[2]) || 0));
  return {
    grid: { left: 4, right: 12, top: 12, bottom: 30, containLabel: true },
    tooltip: {
      formatter: (p: any) => `${WEEK[p.value[1]]} ${p.value[0]}:00 · ${p.value[2]} 单`,
    },
    xAxis: {
      type: 'category',
      data: Array.from({ length: 24 }, (_, i) => `${i}h`),
      splitArea: { show: false },
      ...AXIS_STYLE,
      splitLine: { show: false },
      axisLabel: { color: '#8F959E', fontSize: 10, interval: 2 },
    },
    yAxis: {
      type: 'category',
      data: WEEK,
      inverse: true,
      ...AXIS_STYLE,
      splitLine: { show: false },
      axisLabel: { color: '#8F959E', fontSize: 10.5 },
    },
    visualMap: {
      min: 0,
      max,
      show: false,
      inRange: { color: ['#FFF4EE', '#FFD6C2', '#FFAE8D', '#FF7A45'] },
    },
    series: [
      {
        type: 'heatmap',
        data: matrix,
        itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 3 },
        emphasis: { itemStyle: { borderColor: '#FF7A45', borderWidth: 1 } },
      },
    ],
  };
}

export function campusOption(list: { name: string; value: number }[]) {
  const sorted = [...list].sort((a, b) => a.value - b.value);
  return {
    grid: { left: 4, right: 30, top: 8, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: { type: 'value', ...AXIS_STYLE, axisLine: { show: false } },
    yAxis: {
      type: 'category',
      data: sorted.map((i) => i.name),
      ...AXIS_STYLE,
      splitLine: { show: false },
      axisLabel: { color: '#646A73', fontSize: 11 },
    },
    series: [
      {
        type: 'bar',
        barWidth: 14,
        data: sorted.map((i) => i.value),
        itemStyle: {
          borderRadius: [0, 7, 7, 0],
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 1,
            y2: 0,
            colorStops: [
              { offset: 0, color: '#FFC9B2' },
              { offset: 1, color: '#FF7A45' },
            ],
          },
        },
        label: { show: true, position: 'right', color: '#8F959E', fontSize: 11 },
      },
    ],
  };
}
