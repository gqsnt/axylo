import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

const points = (x, y) => Array.from(x, (value, i) => [value, y[i]]);
const series = ({ x, ys, names }) => ys.map((y, i) => ({ type: 'line', name: names[i], data: points(x, y), showSymbol: false, sampling: 'minmax' }));

export function mount(host, data) {
  const chart = echarts.init(host);
  chart.setOption({
    animation: false,
    xAxis: { type: 'value', min: 'dataMin', max: 'dataMax' },
    yAxis: { type: 'value', scale: true },
    legend: { bottom: 0 },
    tooltip: { trigger: 'axis' },
    series: series(data),
  });
  return { update: next => chart.setOption({ series: series(next) }) };
}

export function mountStream(host, data) {
  const chart = mount(host, data);
  const window = { x: Array.from(data.x), ys: data.ys.map(y => Array.from(y)), names: data.names };
  return {
    append(x, ys) {
      window.x.push(x);
      window.x.shift();
      ys.forEach((y, i) => { window.ys[i].push(y); window.ys[i].shift(); });
      chart.update(window);
    },
  };
}
