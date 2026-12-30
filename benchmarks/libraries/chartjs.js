import { Chart, Decimation, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip } from 'chart.js';

Chart.register(Decimation, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip);

const colors = ['#2a6fdb', '#c2570c', '#0f7b4d'];
const points = (x, y) => Array.from(x, (value, i) => ({ x: value, y: y[i] }));

// The settings its performance guide recommends: pre-parsed sorted data, decimation, no points, no animation.
export function mount(host, { x, ys, names }) {
  const chart = new Chart(host.appendChild(document.createElement('canvas')), {
    type: 'line',
    data: { datasets: ys.map((y, i) => ({ label: names[i], data: points(x, y), borderColor: colors[i], borderWidth: 2, pointRadius: 0 })) },
    options: {
      animation: false,
      parsing: false,
      normalized: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: { x: { type: 'linear' } },
      plugins: { decimation: { enabled: true, algorithm: 'min-max' } },
    },
  });
  return {
    chart,
    update(next) {
      next.ys.forEach((y, i) => { chart.data.datasets[i].data = points(next.x, y); });
      chart.update('none');
    },
  };
}

export function mountStream(host, data) {
  const { chart } = mount(host, data);
  return {
    append(x, ys) {
      ys.forEach((y, i) => {
        const { data: window } = chart.data.datasets[i];
        window.push({ x, y });
        window.shift();
      });
      chart.update('none');
    },
  };
}
