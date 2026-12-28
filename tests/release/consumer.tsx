import {createElement as react, createRef} from 'react';
import {createRoot} from 'react-dom/client';
import {h as vue, defineComponent, createApp} from 'vue';
import {h as preact, render as preactRender} from 'preact';
import type {Action} from 'svelte/action';
import {createRoot as solidRoot, createSignal} from 'solid-js';
import type {LineOptions, LinePoint} from 'axylo';
import {createAxyloController} from '@axylo/framework-core';
import {lineDriver} from 'axylo/charts/line';
import {AxyloLine as ReactLine, type AxyloChartRef} from '@axylo/react';
import {AxyloLine as VueLine} from '@axylo/vue';
import {AxyloLine as PreactLine} from '@axylo/preact';
import {axyloLine} from '@axylo/svelte';
import {AxyloLine as SolidLine, createAxyloChart} from '@axylo/solid';
declare const host: HTMLDivElement;
const options: LineOptions={label:'Orders',data:{x:[1,2],series:[{name:'Q',values:[3,7]}]}};
const ref=createRef<AxyloChartRef<LineOptions,LinePoint>>();
const reactNode=<ReactLine options={options} ref={ref}/>;
createRoot(host).render(reactNode);
const react2=react(ReactLine,{options});
// @ts-expect-error malformed line options rejected
const badReact=<ReactLine options={{}}/>;
const v=vue(VueLine,{options});
createApp(defineComponent({setup:()=>()=>v})).mount(host);
type VueProps=InstanceType<typeof VueLine>['$props'];
const vp:VueProps={options};
// @ts-expect-error malformed line options rejected
const badVue:VueProps={options:{}};
const pn=preact(PreactLine,{options});
preactRender(pn,host);
// @ts-expect-error malformed line options rejected
const badPreact=PreactLine({options:{}});
const a:Action<HTMLElement,{options:LineOptions}>=axyloLine;
// @ts-expect-error malformed line options rejected
axyloLine(host,{options:{}});
solidRoot(()=>{const [current]=createSignal(options);const node=SolidLine({get options(){return current()}});createAxyloChart(()=>host,()=>({driver:lineDriver,options:current()}));return node;});
// @ts-expect-error malformed line options rejected
SolidLine({options:{}});
const controller=createAxyloController(host,{driver:lineDriver,options}); controller.destroy();
