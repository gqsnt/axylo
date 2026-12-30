import UPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';

const colors = ['#2a6fdb', '#c2570c', '#0f7b4d'];

export function mount(host, { x, ys, names }) {
  const chart = new UPlot({
    width: host.clientWidth,
    // The live legend sits below the plot.
    height: host.clientHeight - 30,
    scales: { x: { time: false } },
    series: [{}, ...names.map((label, i) => ({ label, stroke: colors[i], width: 2 }))],
  }, [x, ...ys], host);
  return { update: next => chart.setData([next.x, ...next.ys]) };
}

export function mountStream(host, data) {
  const chart = mount(host, data);
  // uPlot has no append: its documentation streams by passing a new window to setData.
  const window = [Array.from(data.x), ...data.ys.map(y => Array.from(y))];
  return {
    append(x, ys) {
      [x, ...ys].forEach((value, i) => { window[i].push(value); window[i].shift(); });
      chart.update({ x: window[0], ys: window.slice(1) });
    },
  };
}
