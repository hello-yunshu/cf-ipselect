// SPDX-License-Identifier: AGPL-3.0-only
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('loon/parser.js','utf8');
const input = fs.readFileSync('tests/cloud','utf8');
const ip='162.159.140.220';
function parse({text=input,ips=[ip],args={},cache={},status=200,body='',fail=false}={}) {
  const calls=[], results=[];
  vm.runInNewContext(src,{
    $persistentStore:{read:k=>cache[k],write:(v,k)=>{cache[k]=v;return true}},$resource:text,$argument:{domain:'speed.cloudflare.com',...args},
    $done:s=>results.push(s),
    $dns:{query(o,cb){assert.equal(o.domain,'speed.cloudflare.com');cb(null,{answers:ips.map(value=>({type:'A',value}))})}},
    $httpClient:{get(o,cb){calls.push(o);if(fail)throw Error();cb(null,{status},body)}}
  },{timeout:500});
  assert.equal(results.length,1);
  return {out:results[0],calls};
}
test('keep original and preserve TLS, WS, path and credentials',()=>{
  const {out,calls}=parse();
  assert.equal(calls.length,0);
  assert.equal(out,input+input.replace('speed.cloudflare.com',ip).replace('Fixture','CFIS-speed.cloudflare.com-'+ip));
  assert.equal(parse({text:out}).out,out);
});
test('reject unsafe or ambiguous templates',()=>{
  for(const text of [input+input,'[Proxy]\n'+input,input.replace('false','true'),input.replace('tls-name','sni'),input.replace('443','80'),input.replace('ws','tcp'),input.replace('vmess','other')])
    assert.equal(parse({text}).out,text);
});
test('no public source can override invalid DNS',()=>{
  for(const ips of [[],[ip,'127.0.0.1'],['104.32.0.1'],['172.72.0.1'],['192.168.0.2'],['104.16.0.999']]){
    const {out,calls}=parse({ips,args:{thirdParty:true}});
    assert.equal(out,input);assert.equal(calls.length,0);
  }
});
test('source is opt-in, bounded, deduplicated and receives no credentials',()=>{
  const body=[ip,'192.0.2.1','104.16.1.2:80','104.17.2.3#tag','104.16.1.4'].join('\n');
  const {out,calls}=parse({args:{thirdParty:true,mode:'节能'},body});
  assert.equal(calls[0].url,'https://raw.githubusercontent.com/DustinWin/BestCF/bestcf/bestcf-ip.txt');
  assert.equal(calls[0].insecure,false);
  assert.equal(calls[0]['auto-redirect'],false);
  assert.doesNotMatch(JSON.stringify(calls),/cloudflare.com|00000000/);
  assert.equal(out.trim().split('\n').length,4);
  assert.match(out,/104\.17\.2\.3/);
});
test('network failure, invalid source and oversized body keep DNS candidates',()=>{
  for(const opt of [{fail:true},{status:500},{body:'104.16.0.1\n'+'x'.repeat(65536)}])
    assert.equal(parse({args:{thirdParty:true},...opt}).out,parse().out);
  assert.equal(parse({args:{source:'https://example.com'}}).calls.length,0);
});
test('switches, mixed candidates and cache reuse',()=>{
  const args={thirdParty:true,mode:'节能'},cache={};
  const first=parse({args,cache,body:'104.16.1.5#test\n104.16.1.7\n104.16.1.8'});
  assert.equal(first.calls.length,2);
  assert.equal(first.out.trim().split('\n').length,5);
  assert.match(first.out,/104\.16\.1\.5/);
  const second=parse({args,cache});
  assert.equal(second.calls.length,0);
  assert.equal(second.out,first.out);
});
test('stale cache only on failure within retention',()=>{
  const args={thirdParty:true};
  const cache={'cfis.v2.dustinwin':JSON.stringify({ips:['104.17.1.1','127.0.0.1'],at:Date.now()-8*3600000})};
  assert.match(parse({args,cache,fail:true}).out,/104\.17\.1\.1/);
  assert.doesNotMatch(parse({args,cache,fail:true}).out,/127\.0\.0\.1/);
  cache['cfis.v2.dustinwin']=JSON.stringify({ips:['104.17.1.1'],at:Date.now()-73*3600000});
  assert.doesNotMatch(parse({args,cache,fail:true}).out,/104\.17\.1\.1/);
});
const candidates=Array.from({length:15},(_,i)=>'104.16.1.'+(i+1)).join('\n');
test('off ignores legacy flags and cached third-party IPs',()=>{
  const cache={'cfis.v2.dustinwin':JSON.stringify({ips:['104.17.1.1'],at:Date.now()})};
  for(const thirdParty of [undefined,false,'false']){
    const r=parse({args:{thirdParty,official:true,cmcc:true,dustinwin:true},cache,body:candidates});
    assert.deepEqual(r,parse());
  }
});
test('single switch controls all sources',()=>{
  const r=parse({args:{thirdParty:'true'},body:candidates});
  assert.equal(new Set(r.calls.map(o=>o.url)).size,4);
});
test('presets control final size',()=>{
  for(const [mode,n] of [['智能',8],['节能',4],['性能',12]]){
    const {out}=parse({args:{mode,thirdParty:true},body:candidates});
    assert.equal(out.trim().split('\n').length,n+1);
  }
});
const scheduler=fs.readFileSync('loon/scheduler.js','utf8');
const names=[1,2,3].map(n=>'CFIS-example.com-104.16.0.'+n);
function check({store={},args={},ms=[500,100,400],current=names[0],changed=false,unstable=false}={}){
  let now=Number(store['cfis.scheduler.v2.full']||1800000000000)+900000,log,done=0,lists=0;
  const calls=[],selected=[],tasks=[];
  vm.runInNewContext(scheduler,{
    $argument:args,Date:{now:()=>now},console:{log:v=>log=v},
    $persistentStore:{read:k=>store[k],write:(v,k)=>{store[k]=v;return true}},
    $config:{
      getSubPolicies(g,cb){lists++;cb(JSON.stringify(names.map(name=>({type:'node',name}))))},
      getSelectedPolicy(){return changed && lists>1 ? names[2] : current},
      setSelectPolicy(g,n){assert.equal(g,'CFISSmart');selected.push(n);return true}
    },
    $httpClient:{get(o,cb){
      const t=ms[names.indexOf(o.node)];
      const fail=unstable && calls.includes(o.node);
      calls.push(o.node);
      tasks.push({at:now+t,fn:()=>cb(null,{status:fail || !t?503:204})});
    }},
    setTimeout(fn,delay){if(delay===10000)tasks.push({at:now+delay,fn});return 1},
    clearTimeout(){},$done(){done++}
  },{timeout:500});
  while(tasks.length){const t=tasks.sort((a,b)=>a.at-b.at).shift();now=t.at;t.fn()}
  assert.equal(done,1);
  return {calls,selected,log};
}
test('confirm winner then reuse, network change forces comparison',()=>{
  const store={};
  assert.deepEqual(check({store}).selected,[names[1]]);
  assert.equal(check({store,current:names[1]}).calls.length,1);
  assert.equal(check({store,current:names[1],args:'network'}).calls.length,4);
});
test('failures, recheck failure, tolerance and manual changes do not switch',()=>{
  for(const opts of [{ms:[0,0,0]},{unstable:true},{ms:[150,100,400]},{changed:true}])
    assert.deepEqual(check(opts).selected,[]);
});
test('only simple settings are exposed and all references are declared',()=>{
  for(const [name,expected] of [
    ['CF-IPSelect',['domain','mode','thirdParty']],
    ['CF-IPSelect-Scheduler',['enabled','network']]
  ]){
    const file=fs.readFileSync('loon/'+name+'.lpx','utf8');
    const names=file.split('[Argument]')[1].split('[Script]')[0].trim().split('\n').map(s=>s.split(' = ')[0]);
    assert.deepEqual(names,expected);
    assert.doesNotMatch(file,/高级|自定义/);
    for(const [,key] of file.matchAll(/\$\{(\w+)\}/g)) assert.ok(names.includes(key));
  }
});
test('old custom arguments fall back to smart preset',()=>{
  const r=parse({args:{mode:'自定义',limit:16,timeout:4000,thirdParty:true},body:candidates});
  assert.equal(r.out.trim().split('\n').length,9);
  assert.equal(r.calls[0].timeout,2500);
});
