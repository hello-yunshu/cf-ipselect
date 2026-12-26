// SPDX-License-Identifier: AGPL-3.0-only
// Run from repository root: swift tests/mac-runtime.swift
import Foundation
import JavaScriptCore
let ctx = JSContext()!
ctx.exceptionHandler = { _, value in
    print("JavaScriptCore failure:", value?.toString() ?? "unknown")
    exit(1)
}
ctx.setObject(try String(contentsOfFile: "loon/host.js", encoding: .utf8), forKeyedSubscript: "source" as NSString)
ctx.evaluateScript(#"""
const state = {};
let now = 1700000000000, events = [];
function later(fn,delay) {
  const job={fn,at:now+delay}; events.push(job); return job;
}
function advance(ms) {
  const until=now+ms;
  while(events.sort((a,b)=>a.at-b.at).length && events[0].at<=until){
    const e=events.shift(); now=e.at; if(!e.cancel)e.fn();
  }
  now=until;
}
function assert(ok,why){ if(!ok)throw Error(why); }
function invoke(kind,ip,latency) {
  const log={calls:0,out:[]};
  const options={domain:'edge.example.com',minutes:60};
  if(kind==='change') options.network=true; else options.timer=true;
  const run=Function('$argument','$resource','$persistentStore','$dns','$httpClient','$done','Date','setTimeout','clearTimeout',source);
  run(options,kind==='parser'?'cfis':undefined,
    {read:k=>state[k],write:(v,k)=>{state[k]=v;return true}},
    {query:(o,cb)=>later(()=>cb(null,{server:'DNS',answers:[{type:'A',value:ip}]}),1200)},
    {get:(o,cb)=>{log.calls++;later(()=>cb(null,{status:403,headers:{'Cf-Ray':'fixture'}}),latency)}},
    v=>log.out.push(v),{now:()=>now},later,e=>e.cancel=true);
  return log;
}
const ip='104.16.1.1';
const first=invoke('timer',ip,1600);
advance(1400);
const change=invoke('change',ip,1600);
advance(4000);
assert(first.out.length===1 && !Object.keys(state).some(k=>k.includes('.next.') && state[k]),'old generation published');
advance(9500);
assert(change.out.length===1 && change.calls===2,'debounce must not consume the probe budget');
const repeat=invoke('timer',ip,100);
assert(repeat.out.length===1 && repeat.calls===0,'interval gate');
const parsed=invoke('parser',ip,100);
advance(30000);
assert(parsed.calls===0 && parsed.out.length===1 && parsed.out[0].includes('edge.example.com = '+ip),'publish validated pending result');
advance(3600000);
const due=invoke('timer',ip,100);
advance(30000);
assert(due.calls===2 && due.out.length===1,'timer rearmed');
"""#)
print("PASS JavaScriptCore: stale work, network delay, reuse, parser, timer")
