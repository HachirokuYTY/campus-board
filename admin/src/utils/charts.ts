import * as echarts from 'echarts/core';
import { BarChart, HeatmapChart, LineChart, PieChart } from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([
  LineChart,
  BarChart,
  PieChart,
  HeatmapChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapComponent,
  CanvasRenderer,
]);

export const CHART_PALETTE = ['#FF7A45', '#4EA8DE', '#3ECFA0', '#FFB800', '#8B5CF6', '#FFAE8D'];

export const AXIS_STYLE = {
  axisLine: { lineStyle: { color: '#EDEDED' } },
  axisTick: { show: false },
  axisLabel: { color: '#8F959E', fontSize: 11 },
  splitLine: { lineStyle: { color: '#F2F3F5' } },
};

export default echarts;
