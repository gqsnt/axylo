import 'axylo/style.css';
import { lineDriver } from 'axylo/charts/line';
import { createAxyloController } from '@axylo/framework-core';
import { createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AxyloLine as ReactLine } from '@axylo/react';
import { createApp, h, shallowRef } from 'vue';
import { AxyloLine as VueLine } from '@axylo/vue';
import { h as preact, render } from 'preact';
import { AxyloLine as PreactLine } from '@axylo/preact';
import { mount, unmount } from 'svelte';
import SvelteLine from './Chart.js';
import { createRoot as solidRoot, createSignal, createMemo } from 'solid-js';
import { AxyloLine as SolidLine, createAxyloChart } from '@axylo/solid';

const bindings = {
  controller(host, options) {
    const chart = createAxyloController(host, { driver: lineDriver, options });
    return [options => chart.update({ driver: lineDriver, options }), () => chart.destroy()];
  },
  react(host, options) {
    const root = createRoot(host);
    const draw = options => root.render(createElement(StrictMode, null, createElement(ReactLine, { options })));
    draw(options);
    return [draw, () => root.unmount()];
  },
  vue(host, options) {
    const state = shallowRef(options);
    const app = createApp(() => h(VueLine, { options: state.value }));
    app.mount(host);
    return [next => { state.value = next; }, () => app.unmount()];
  },
  preact(host, options) {
    const draw = options => render(preact(PreactLine, { options }), host);
    draw(options);
    return [draw, () => render(null, host)];
  },
  svelte(host, options) {
    const chart = mount(SvelteLine, { target: host, props: { options } });
    return [next => chart.replace(next), () => unmount(chart)];
  },
  "solid-late-ref"(host, options) {
    return solidRoot(dispose => {
      const [current, update] = createSignal(options);
      let ref;
      createAxyloChart(() => ref, () => ({ driver: lineDriver, options: current() }));
      ref = host;
      return [update, dispose];
    });
  },
  solid(host, options) {
    return solidRoot(dispose => {
      const [current, update] = createSignal(options);
      const derived = createMemo(() => current());
      host.append(SolidLine({ get options() { return derived().label === 'Orders' ? current() : derived(); } }));
      return [update, dispose];
    });
  },
};

window.mountChart = name => {
  const host = document.createElement('div');
  document.querySelector('main').replaceChildren(host);
  const options = (label, values) => ({ label, data: { x: [1, 2, 3], series: [{ name: 'Q', values }] } });
  const [update, dispose] = bindings[name](host, options('Orders', [4, 7, 5]));
  window.replaceChart = () => update(options('Returns', [2, 1, 3]));
  window.disposeChart = dispose;
};
