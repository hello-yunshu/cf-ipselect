const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('node:fs').readFileSync('loon/host.js','utf8');
const ips=['104.16.1.1','104.16.2.2'];
function simulate({background=false,opts={},notices=[],input='cfis',domain='edge.example.com',queries=[],ssid="",fallback=[],a=ips,third=false,latencies={},fail=false,map=false,store={}}={}){
  const calls=[],out=[],tasks=[];
  let time=(store.clock||1000000000)+5000;store.clock=time;
  vm.runInNewContext(src,{
    $notification:{post:(...args)=>notices.push(args)},
    $config:{getConfig:()=>JSON.stringify({ssid:typeof ssid==="function"?ssid():ssid})},
    $resource:background?undefined:input,$argument:{...opts,domain,thirdParty:third},
    $persistentStore:{read:k=>store[k],write:(v,k)=>store[k]=v},
    Date:{now:()=>time},setTimeout(fn,t){if(t===8000)tasks.push({at:time+t,cb:fn})},clearTimeout(){},$done:v=>out.push(v),
    $dns:{query(o,cb){queries.push(o);cb(null,{server:o.server||(map?'Host Map':'DNS'),answers:(o.server?fallback:typeof a==="function"?a(o.domain):a).map(value=>({value,type:'A'}))})}},
    $httpClient:{get(o,cb){
      calls.push(o.url);
      if(o.url.startsWith('https:'))return cb(null,{status:200},'127.0.0.1\n104.16.3.3#EU');
      tasks.push({at:time+(latencies[o.url.split('/')[2]]?.shift() ?? (o.url.includes(ips[0])?300:60)),cb:()=>cb(typeof fail==="function"?fail(o.url):fail,{status:403,headers:{'Cf-Ray':'ok'}})});
    }}
  });
  while(tasks.length){const t=tasks.sort((x,y)=>x.at-y.at).shift();time=t.at;t.cb()}
  assert.equal(out.length,1);
  return {result:out[0],calls};
}
test('select faster address and verify twice without transmitting domain',()=>{
 const {result,calls}=simulate();
 assert.match(result,/edge\.example\.com = 104\.16\.2\.2/);
 assert.equal(calls.length,3);
 assert.ok(calls.every(u=>!u.includes('example.com') && u.startsWith('http://104.16.')));
});
test('no mapping from failures, mixed DNS or unknown Host rules',()=>{
 for(const opts of [{fail:true},{a:[]},{a:[...ips,'127.0.0.1']},{map:true}])
   assert.doesNotMatch(simulate(opts).result,/\[Host\]/);
 assert.equal(simulate({input:'foreign'}).result,'foreign');
});
test('opt-in source, reject private IP and preserve original DNS across refresh',()=>{
 const store={};
 const {calls}=simulate({third:true,store});
 assert.ok(calls.some(u=>u.includes('104.16.3.3')));
 assert.ok(!calls.some(u=>u.includes('127.0.0.1')));
 simulate({store});
 assert.match(simulate({map:true,a:[ips[1]],store}).result,/\[Host\]/);
});
test('background measures, parser applies only after DNS check and only once',()=>{
 const store={},opts={timer:true,minutes:60};
 const job=simulate({store,opts,background:true});
 assert.equal(job.result,undefined);
 assert.equal(job.calls.length,3);
 assert.equal(simulate({store,opts,background:true}).calls.length,0);
 assert.equal(simulate({store,opts,a:['127.0.0.1']}).result.includes('[Host]'),false);
 const published=simulate({store,opts});
 assert.equal(published.calls.length,0);
 assert.match(published.result,/104\.16\.2\.2/);
 assert.equal(simulate({store,opts}).calls.length,3);
});
test('network change forces recheck and disabled timers do nothing',()=>{
 const store={};
 assert.equal(simulate({background:true,store}).calls.length,0);
 simulate({background:true,store,opts:{timer:true}});
 assert.equal(simulate({background:true,store,opts:{network:true}}).calls.length,3);
});
test('Fake-IP and local DNS answers prevent probes and cached Host publication',()=>{
  for(const ip of ['198.18.0.135','198.19.255.255','10.0.0.1','172.16.0.1',
    '192.168.1.1','169.254.1.1','100.64.0.1']){
    for(const a of [[ip],[ips[0],ip]]){
      const store={},opts={timer:true,minutes:60},third=true;
      assert.ok(simulate({store,opts,third,background:true}).calls.length);
      const {result,calls}=simulate({store,opts,third,a});
      assert.deepEqual(calls,[]);
      assert.doesNotMatch(result,/\[Host\]/);
      assert.deepEqual(simulate({opts,third,a,background:true}).calls,[]);
    }
  }
});
test('merged timer is opt-in, every quarter hour at second zero',()=>{
  const plugin=require('node:fs').readFileSync('loon/CF-IPSelect-Host.lpx','utf8');
  assert.match(plugin,/^timer = switch,false,/m);
  const jobs=plugin.split('\n').filter(line=>line.startsWith('cron '));
  assert.equal(jobs.length,1);
  assert.ok(jobs[0].startsWith('cron "0 */15 * * * *" then script('));
  assert.ok(jobs[0].includes('${timer}}) with enable=${timer},'));
});
test('only opt-in pure Fake-IP uses one explicit Cloudflare DoH query',()=>{
 const a=['198.18.0.1','198.19.255.254'],opts={doh:true},queries=[];
 const ok=simulate({a,opts,queries,fallback:ips});
 assert.match(ok.result,/104\.16\.2\.2/);
 assert.equal(queries.length,2);
 assert.equal(queries[1].protocol,'doh');
 assert.equal(queries[1].server,'https://cloudflare-dns.com/dns-query');
 for(const change of [{opts:{}},{map:true},{a:[...a,ips[0]]},{a:['10.0.0.1']},{domain:'nas.lan'},{domain:'dev.home.arpa'},{domain:'192.168.1.1'}]){
   const q=[];
   assert.deepEqual(simulate({a,opts,queries:q,fallback:ips,...change}).calls,[]);
   assert.ok(q.every(o=>!o.server));
 }
 for(const fallback of [[],a,['127.0.0.1',...ips],['8.8.8.8']]){
   const q=[];
   assert.deepEqual(simulate({a,opts,queries:q,fallback,third:true}).calls,[]);
   assert.equal(q.length,2);
 }
});
test('old predicted winner requires a live check and fails over without retrying it',()=>{
 for(const fail of [false,true,'winner']){
  const store={},opts={timer:true};
  simulate({background:true,store,opts});
  store.clock+=120000;
  const {result,calls}=simulate({store,opts,fail:fail==='winner'?url=>url.includes(ips[1]):fail});
  assert.equal(calls.filter(url=>url.includes(ips[1])).length,1);
  if(fail===true)assert.doesNotMatch(result,/\[Host\]/);
  else assert.ok(result.includes(fail?ips[0]:ips[1]));
  if(!fail)assert.equal(calls.length,1);
 }
});
test('a failed single cached candidate finishes without an empty worker queue',()=>{
 const opt={store:{},opts:{timer:true},a:[ips[0]]};
 simulate({...opt,background:true});
 opt.store.clock+=120000;
 const out=simulate({...opt,fail:true});
 assert.equal(out.calls.length,1);
 assert.doesNotMatch(out.result,/\[Host\]/);
});
test('parser activity advances without extending Host Map DNS lifetime',()=>{
 const store={},key='cfis.host.4.edge.example.com.false';
 simulate({store});
 const at=JSON.parse(store[key]).at;
 simulate({store,map:true,a:[ips[1]]});
 assert.equal(JSON.parse(store[key]).at,at);
 const event=JSON.parse(store[key+'.last.parser']);
 assert.ok(event.time>at);
 assert.equal(event.ip,ips[1]);
 simulate({store,a:['192.168.1.1']});
 assert.equal(JSON.parse(store[key+'.last.parser']).ip,null);
});
test('read-only status separates parser and measurement events',()=>{
 const store={},opts={timer:true};
 simulate({store,opts,background:true});
 simulate({store,opts});
 const source=require('node:fs').readFileSync('loon/status.js','utf8');
 const logs=[];
 vm.runInNewContext(source,{$argument:'edge.example.com',$persistentStore:{read:k=>store[k]},
   console:{log:v=>logs.push(v)},$done(){}});
 assert.match(logs[0],/订阅解析.*缓存复用/);
 assert.match(logs[0],/定时测速/);
 assert.doesNotMatch(logs[0],/网络切换测速/);
});
test('prefer a steady runner-up if the initial winner slows down',()=>{
 const {result,calls}=simulate({latencies:{[ips[0]]:[30,850],[ips[1]]:[90,100]}});
 assert.ok(result.includes(ips[1]));
 assert.equal(calls.length,4);
});
test('only confirm potential winners and keep prior within 80 ms',()=>{
 for(const delay of [160,161]){
   const store={};
   simulate({store,a:[ips[0]]});
   const {result,calls}=simulate({store,latencies:{[ips[0]]:[40,delay],[ips[1]]:[80,80]}});
   assert.ok(result.includes(delay===160?ips[0]:ips[1]));
   assert.equal(calls.length,delay===160?3:4);
 }
});
test('a slow cache check starts a fresh comparison',()=>{
 const store={},opts={timer:true};
 simulate({store,opts,background:true});
 store.clock+=120000;
 const {result}=simulate({store,opts,latencies:{[ips[1]]:[800,810,820]}});
 assert.ok(result.includes(ips[0]));
});
test('adaptive confirmations match exhaustive two-sample ranking',()=>{
 const a=[...ips,'104.16.3.3'];
 let seed=17;
 function sample(){seed=(seed*16807)%2147483647;return seed%900+1;}
 for(let n=0;n<90;n++){
   const store={},prior=n%4;
   if(prior<a.length)simulate({a:[a[prior]],store});
   const latencies=Object.fromEntries(a.map(ip=>[ip,[sample(),sample()]]));
   const scores=a.map((ip,i)=>({ip,t:Math.max(...latencies[ip])-(i===prior?80:0)}));
   const {result,calls}=simulate({a,store,latencies});
   const selected=scores.find(x=>result.includes(' = '+x.ip+'\n'));
   assert.equal(selected.t,Math.min(...scores.map(x=>x.t)));
   assert.equal(latencies[selected.ip].length,0);
   assert.ok(calls.length>=4 && calls.length<=6);
 }
});
test('separate predictions across networks without retaining plaintext names',()=>{
 const store={},opts={timer:true},job={opts,store,background:true};
 for(const ssid of ['private-home','private-office','']){
   assert.equal(simulate({...job,ssid}).calls.length,3);
   assert.equal(simulate({...job,ssid}).calls.length,0);
 }
 assert.equal(simulate({store,opts,ssid:'private-home'}).calls.length,0);
 assert.ok(!JSON.stringify(store).includes('private-'));
});
test('network name change during a run prevents publication',()=>{
 let n=0;
 const out=simulate({ssid:()=>++n===1?'first':'second'});
 assert.doesNotMatch(out.result,/\[Host\]/);
});
test('previous network receives no prior-IP tolerance on new network',()=>{
 const store={};
 simulate({store,ssid:'first',a:[ips[0]]});
 const out=simulate({store,ssid:'second',latencies:{[ips[0]]:[110,110]}});
 assert.ok(out.result.includes(ips[1]));
});
test('timer checks a published address and stages a replacement before the full interval',()=>{
 const store={},opts={timer:true,minutes:60},job={store,opts,background:true};
 simulate(job);
 simulate({store,opts});
 store.clock+=900000;
 const map={map:true,a:[ips[1]]};
 const check=simulate({...job,...map,fail:u=>u.includes(ips[1])});
 assert.equal(check.calls.length,3);
 assert.equal(check.calls.filter(u=>u.includes(ips[1])).length,1);
 const applied=simulate({store,opts,...map});
 assert.ok(applied.result.includes(ips[0]));
 assert.equal(applied.calls.length,0);
});
test('successful check does not extend the full interval, energy saver skips check',()=>{
 for(const mode of ['节能','智能','性能']){
   const job={store:{},opts:{mode,timer:true,minutes:60},background:true};
   simulate(job);
   job.store.clock+=900000;
   assert.equal(simulate(job).calls.length,mode==='节能'?0:1);
   job.store.clock+=2700000;
   assert.equal(simulate(job).calls.length,3);
 }
});
test('no probe on private DNS and no stale pending address after failed health check',()=>{
 const store={},opts={timer:true},job={store,opts,background:true};
 simulate(job);
 store.clock+=900000;
 assert.equal(simulate({...job,a:['10.0.0.1']}).calls.length,0);
 simulate({...job,fail:true});
 assert.equal(simulate(job).calls.length,3);
});
test('plugin homepage and install links target the intended public resources only',()=>{
 const read=path=>require('node:fs').readFileSync(path,'utf8');
 const plugin=read('loon/CF-IPSelect-Host.lpx');
 const root='https://raw.githubusercontent.com/hello-yunshu/cf-ipselect/';
 const home=plugin.match(/^#!homepage=(.+)$/m)[1];
 const prefix='https://www.nsloon.com/openloon/import?';
 assert.equal(home,'https://github.com/hello-yunshu/cf-ipselect');
 const feed=prefix+'nodelist='+encodeURIComponent(root+'v0.7.1/loon/feed.txt');
 assert.ok(read('README.md').indexOf(feed)<read('README.md').indexOf('import?plugin='));
 const version=plugin.match(/cf-ipselect\/(v[\d.]+)\/loon\/host.js/)[1];
 const install=prefix+'plugin='+encodeURIComponent(root+version+'/loon/CF-IPSelect-Host.lpx');
 for(const path of ['README.md','CHANGELOG.md']){
   assert.ok(read(path).slice(0,1000).includes(install));
   assert.ok(read(path).slice(0,1000).includes(feed));
 }
});
test('public feed works before setup and only the exact template is converted',()=>{
 const feed=require('node:fs').readFileSync('loon/feed.txt','utf8');
 assert.equal(feed,'[Proxy]\nCFIS-备用-仅承载映射 = http,127.0.0.1,1\n');
 assert.equal(simulate({input:feed,domain:''}).result,feed);
 for(const input of [feed,'\uFEFF'+feed.replaceAll('\n','\r\n'),'cfis\n']){
   assert.equal(simulate({input}).result,simulate().result);
 }
 const foreign=feed+'extra = http,127.0.0.1,2\n';
 assert.deepEqual(simulate({input:foreign}),{result:foreign,calls:[]});
});
test('a full parser run resets timer deadline without disabling manual comparisons',()=>{
 const job={store:{},opts:{timer:true,minutes:60}};
 assert.equal(simulate(job).calls.length,3);
 assert.equal(simulate({...job,background:true}).calls.length,0);
 job.store.clock+=900000;
 assert.equal(simulate({...job,background:true}).calls.length,1);
 job.store.clock+=2700000;
 assert.equal(simulate({...job,background:true}).calls.length,3);
});
test('pending alerts are opt-in, private and limited across network events',()=>{
 const job={store:{},notices:[],opts:{network:true},background:true};
 simulate(job);
 assert.equal(job.notices.length,0);
 job.opts.remind=true;
 simulate(job);
 simulate(job);
 assert.equal(job.notices.length,1);
 assert.doesNotMatch(JSON.stringify(job.notices),/example|104\.16/);
 job.store.clock+=1800000;
 simulate({...job,fail:true});
 assert.equal(job.notices.length,1);
 simulate({...job,background:false});
 simulate(job);
 assert.equal(job.notices.length,1);
 simulate({...job,a:[ips[0]]});
 assert.equal(job.notices.length,2);
});
test('notification exceptions do not lose the pending result',()=>{
 const job={opts:{timer:true,remind:true},store:{},notices:{push(){throw Error('unavailable')}}};
 simulate({...job,background:true});
 assert.equal(simulate(job).calls.length,0);
});
test('batch deduplicates domains, isolates DNS rejection and preserves input order',()=>{
 const queries=[];
 const out=simulate({domain:'A.example.com，a.example.com b.example.com;c.example.com ignored.example.com',
  opts:{count:2},queries,a:d=>d==='b.example.com'?['10.0.0.1']:d==='c.example.com'?[ips[1]]:ips});
 assert.deepEqual(queries.map(q=>q.domain),['a.example.com','b.example.com','c.example.com']);
 assert.ok(out.result.startsWith('[Host]\na.example.com = "104.16.2.2,104.16.1.1"\nc.example.com = 104.16.2.2\n[Proxy]'));
});
test('only confirmed IPs are included and fresh cached lists work with Host Map',()=>{
 const job={store:{},opts:{timer:true,count:3}};
 const bg=simulate({...job,background:true});
 assert.equal(bg.calls.length,4);
 const parsed=simulate(job);
 assert.equal(parsed.calls.length,0);
 assert.ok(parsed.result.includes('"104.16.2.2,104.16.1.1"'));
 const failed=simulate({...job,map:true,fail:u=>u.includes(ips[1])});
 assert.ok(failed.result.includes(' = '+ips[0]+'\n'));
 assert.doesNotMatch(failed.result,/104\.16\.2\.2/);
});
test('multi-IP cache respects age, number setting and domain isolation',()=>{
 const job={store:{},opts:{timer:true,count:2,remind:true},domain:'a.example.com b.example.com',notices:[]};
 simulate({...job,background:true});
 assert.equal(job.notices.length,1);
 job.store.clock+=120000;
 assert.equal(simulate(job).calls.length,8);
 simulate({...job,background:true,opts:{...job.opts,network:true,timer:undefined}});
 assert.ok(!simulate({...job,opts:{timer:true}}).result.includes('"'));
});
test('three confirmed addresses are ordered by their worse sample',()=>{
 const out=simulate({opts:{count:3},a:[...ips,'104.16.3.3'],latencies:{[ips[0]]:[10,400],[ips[1]]:[50,50],'104.16.3.3':[100,110]}});
 assert.equal(out.calls.length,6);
 assert.ok(out.result.includes('"104.16.2.2,104.16.3.3,104.16.1.1"'));
});
test('refresh notifications stay off by default for all domains',()=>{
 const notices=[];
 simulate({domain:'a.example.com b.example.com',notices,opts:{timer:true},background:true});
 assert.deepEqual(notices,[]);
 assert.match(require('node:fs').readFileSync('loon/CF-IPSelect-Host.lpx','utf8'),/^remind = switch,false,/m);
});
test('history caps at 20 per domain across source switches and never counts background jobs',()=>{
 const store={},domain='a.example.com b.example.com',key='cfis.history.1.';
 for(let i=0;i<22;i++)simulate({store,domain,third:i%2===0});
 const a=JSON.parse(store[key+'a.example.com']);
 assert.equal(a.length,20);
 assert.equal(a[0].time,store.clock);
 assert.equal(a[0].third,false);
 assert.equal(a[1].third,true);
 assert.deepEqual(a,JSON.parse(store[key+'b.example.com']));
 const before=store[key+'a.example.com'];
 simulate({store,domain,background:true,opts:{timer:true}});
 simulate({store,domain,background:true,opts:{network:true}});
 simulate({store,domain,input:'foreign'});
 assert.equal(store[key+'a.example.com'],before);
});
test('history recovers from corruption and reports elapsed time and failures read-only',()=>{
 const key='cfis.history.1.edge.example.com',store={[key]:'{'};
 simulate({store});
 store.clock+=3595000;
 simulate({store,fail:true});
 const before=JSON.stringify(store),logs=[];
 vm.runInNewContext(require('node:fs').readFileSync('loon/status.js','utf8'),{
   $argument:'edge.example.com',$persistentStore:{read:k=>store[k]},
   console:{log:s=>logs.push(s)},$done(){}});
 assert.match(logs[0],/距上次 01:00:00.*未选出地址/);
 assert.equal(JSON.stringify(store),before);
});
test('status excludes gaps across a known start, never infers downtime from gaps',()=>{
 const source=require('node:fs').readFileSync('loon/status.js','utf8');
 const start=1700000000000;
 const events=[-7200,30,90,150,210,270,870].map(s=>({time:start+1000*s}));
 function report(arg){
   const logs=[];
   vm.runInNewContext(source,{$argument:arg,$persistentStore:{read:k=>k.startsWith('cfis.history.')?JSON.stringify(events):null},
     console:{log:s=>logs.push(s)},$done(){},Date});
   return logs[0];
 }
 const result=report(JSON.stringify({domain:'edge.example.com',startedAt:start}));
 assert.match(result,/跨本次启动，不计入统计/);
 assert.match(result,/中位数 00:01:00/);
 assert.equal(result.split('间隔偏长').length,2);
 assert.doesNotMatch(report('edge.example.com'),/跨本次启动/);
 assert.doesNotMatch(report({domain:'edge.example.com',startedAt:1700000000}),/跨本次启动/);
});
test('source switches reuse original DNS without importing third party candidates into DNS-only mode',()=>{
 const store={};
 simulate({store});
 const start=JSON.parse(store['cfis.host.4.edge.example.com.false']).at;
 const extra='104.16.3.3';
 const on=simulate({store,map:true,a:[ips[1]],third:true,fail:u=>!u.includes(extra)});
 assert.ok(on.result.includes(extra));
 const off=simulate({store,map:true,a:[extra]});
 assert.ok(off.result.includes(ips[1]));
 assert.ok(off.calls.every(u=>!u.includes(extra)&&!u.startsWith('https:')));
 assert.equal(JSON.parse(store['cfis.host.4.edge.example.com.false']).at,start);
 store.clock+=86400000;
 assert.deepEqual(simulate({store,map:true,a:[extra]}).calls,[]);
});
test('new Host installs default to third-party sources and network events only',()=>{
 const text=require('node:fs').readFileSync('loon/CF-IPSelect-Host.lpx','utf8');
 assert.deepEqual([...text.matchAll(/^(\w+) = switch,true,/gm)].map(m=>m[1]),['thirdParty','network']);
 assert.ok(require('node:fs').readFileSync('README.md','utf8').includes('cf-ipselect/main/loon/CF-IPSelect-Host.lpx'));
});
