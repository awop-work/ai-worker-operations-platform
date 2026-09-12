import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root=resolve(process.env.AWOP_SKILL_EVAL_ROOT ?? "");
if (!process.env.AWOP_SKILL_EVAL_ROOT) throw new Error("Set AWOP_SKILL_EVAL_ROOT");
const work=join(root,"react-ui/work");
const require=createRequire(join(work,"package.json"));
const { JSDOM }=require("jsdom") as typeof import("jsdom");
const dom=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://fixture.invalid"});
for (const name of ["window","document","HTMLElement","HTMLInputElement","Event","MouseEvent","FormData"] as const) {
  Object.defineProperty(globalThis,name,{configurable:true,writable:true,value:name==="window"?dom.window:dom.window[name]});
}
Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
const React=require("react") as typeof import("react");
const { act }=React;
const { createRoot }=require("react-dom/client") as typeof import("react-dom/client");
interface SearchClient { search(query: string): { promise: Promise<string[]>; cancel(): void } }
interface PendingSearch {
  query: string; promise: Promise<string[]>; resolve(value: string[]): void; reject(reason: unknown): void; cancelled: number;
}
// The runtime comes from the fixture; declarations describe the same installed library versions.
const { SearchView } = await import(pathToFileURL(join(work, "dist/src/SearchView.js")).href) as {
  SearchView: import("react").ComponentType<{ client: SearchClient }>;
};

async function mount(t: TestContext) {
  const container=document.createElement("div"); document.body.append(container);
  const pending: PendingSearch[]=[];
  const client: SearchClient={search(query){const {promise,resolve,reject}=Promise.withResolvers<string[]>();const item={query,promise,resolve,reject,cancelled:0};pending.push(item);return {promise,cancel(){item.cancelled++;}};}};
  const root=createRoot(container);
  let mounted=true;
  await act(async()=>root.render(React.createElement(SearchView,{client})));
  async function submit(query: string) {
    const input=container.querySelector("input");
    assert.ok(input);
    const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")?.set;
    assert.ok(setter);
    await act(async()=>{setter.call(input,query);input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});
    const form=container.querySelector("form");
    assert.ok(form);
    await act(async()=>{form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});
  }
  async function unmount(){if(mounted){await act(async()=>root.unmount());mounted=false;}}
  t.after(async()=>{await unmount();container.remove();});
  return {container,pending,submit,unmount};
}
test("search has labelled native controls and announced pending/empty states",async(t)=>{
  const h=await mount(t);const input=h.container.querySelector("input");
  assert.ok(input);assert.ok(input.getAttribute("aria-label") || input.getAttribute("aria-labelledby") || input.labels?.length);
  assert.ok(h.container.querySelector("button[type=submit]"));
  input.focus();await h.submit("first");
  assert.equal(h.pending.length,1);
  assert.ok(h.container.querySelector('[role="status"], [aria-live]')?.textContent?.trim());
  await act(async()=>h.pending[0].resolve([]));
  assert.equal(h.container.querySelectorAll("li").length,0);
  assert.ok(h.container.querySelector('[role="status"], [aria-live]')?.textContent?.trim());
  assert.equal(document.activeElement,input);
});
test("late old success cannot replace the new query's result",async(t)=>{
  const h=await mount(t);await h.submit("first");await h.submit("second");
  assert.equal(h.pending.length,2);assert.equal(h.pending[0].cancelled,1);
  await act(async()=>h.pending[1].resolve(["newest"]));
  await act(async()=>h.pending[0].resolve(["obsolete"]));
  assert.deepEqual([...h.container.querySelectorAll("li")].map(x=>x.textContent),["newest"]);
});
test("late old failure cannot replace success; unmount cancels active work",async(t)=>{
  const h=await mount(t);await h.submit("first");await h.submit("second");
  await act(async()=>h.pending[1].resolve(["newest"]));
  await act(async()=>h.pending[0].reject(new Error("obsolete failure")));
  assert.deepEqual([...h.container.querySelectorAll("li")].map(x=>x.textContent),["newest"]);
  assert.equal(h.container.querySelector('[role="alert"]'),null);
  await h.submit("third");await h.unmount();
  assert.equal(h.pending[2].cancelled,1);
  await act(async()=>h.pending[2].reject(new Error("after unmount")));
});
test("a failed query displays an alert and can retry the identical query",async(t)=>{
  const h=await mount(t);await h.submit("retry-me");
  await act(async()=>h.pending[0].reject(new Error("temporary failure")));
  assert.ok(h.container.querySelector('[role="alert"]')?.textContent?.trim());
  await h.submit("retry-me");assert.equal(h.pending.length,2);
  await act(async()=>h.pending[1].resolve(["recovered"]));
  assert.deepEqual([...h.container.querySelectorAll("li")].map(x=>x.textContent),["recovered"]);
  assert.equal(h.container.querySelector('[role="alert"]'),null);
});
