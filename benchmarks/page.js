// Runs in the browser, once per library: run.mjs bundles it with `library` resolving to one file of libraries/.
import * as library from 'library';
import { columns, slice } from './data.js';

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
/** Resolves once what was just drawn has been through style, layout and paint. */
const painted = async () => { await frame(); await frame(); };

function hosts(count) {
  document.body.replaceChildren(...Array.from({ length: count }, () => {
    const host = document.createElement('div');
    host.className = 'host';
    return host;
  }));
  return [...document.body.children];
}

/** What a host shows, as text to compare. */
const picture = host => [
  ...[...host.querySelectorAll('svg path')].map(path => path.getAttribute('d')),
  ...[...host.querySelectorAll('canvas')].map(canvas => canvas.toDataURL()),
].join();

let charts = [];
let live;

window.bench = {
  /** Lays out empty hosts and prepares the data, so neither is part of a measurement. */
  async prepare(count, length, series) {
    this.hosts = hosts(count);
    this.data = this.hosts.map((_, i) => columns(length, series, i + 1));
    this.next = this.hosts.map((_, i) => columns(length, series, i + 101));
    await painted();
  },
  empty: painted,
  async mount() {
    charts = this.hosts.map((host, i) => library.mount(host, this.data[i]));
    await painted();
  },
  async update() {
    charts.forEach((chart, i) => chart.update(this.next[i]));
    await painted();
  },
  async mountStream(length, series) {
    this.hosts = hosts(1);
    this.source = columns(length + 1000, series);
    live = library.mountStream(this.hosts[0], slice(this.source, 0, length));
    this.at = length;
    await painted();
  },
  async append(count) {
    for (let i = 0; i < count; i++, this.at++) {
      live.append(this.source.x[this.at], this.source.ys.map(y => y[this.at]));
      await frame();
    }
    await frame();
  },
  /** Whether new data changes every picture. Asked after a measurement, so an ignored update cannot win. */
  async updates() {
    const before = this.hosts.map(picture);
    charts.forEach((chart, i) => chart.update(this.data[i]));
    await painted();
    return this.hosts.every((host, i) => picture(host) !== before[i]);
  },
  async appends(count) {
    const before = picture(this.hosts[0]);
    await this.append(count);
    return picture(this.hosts[0]) !== before;
  },
  /** Whether every host holds something drawn, so an empty chart cannot win. */
  drawn: () => [...document.querySelectorAll('.host')].every(host => {
    const canvas = host.querySelector('canvas');
    if (host.querySelector('svg path')) return true;
    if (!canvas) return false;
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    return data.some(channel => channel !== 0);
  }),
};
