import { mount } from "svelte";
import "axylo/style.css";
import "./style.css";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
