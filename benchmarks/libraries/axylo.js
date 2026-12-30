import { line } from 'axylo';
import { stream } from 'axylo/features/stream';
import { interactive } from 'axylo/features/interactive';
import { legend } from 'axylo/features/chrome';
import 'axylo/style.css';

const options = ({ x, ys, names }) => ({
  label: 'Benchmark',
  data: { x, series: ys.map((values, i) => ({ name: names[i], values })) },
});

export function mount(host, data) {
  const chart = line(host, options(data));
  return { update: next => chart.update(options(next)) };
}

export function mountStream(host, data) {
  const chart = line(host, options(data), { features: [...interactive(), legend(), stream({ keep: data.x.length })] });
  chart.stream.appendBatch(data.x, data.ys);
  return { append: (x, ys) => chart.stream.append(x, ...ys) };
}
