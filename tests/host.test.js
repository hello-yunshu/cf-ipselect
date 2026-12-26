const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('node:fs').readFileSync('loon/host.js','utf8');
const ips=['104.16.1.1','104.16.2.2'];
function simulate({input='cfis',a=ips,third=false,fail=false,map=false,store={}}={}){
  const calls=[],out=[],tasks=[];
  let time=1000000000;
  vm.runInNewContext(src,{
    $resource:input,$argument:{domain:'edge.example.com',thirdParty:third},
    $persistentStore:{read:k=>store[k],write:(v,k)=>store[k]=v},
    Date:{now:()=>time},setTimeout(){},clearTimeout(){},$done:v=>out.push(v),
    $dns:{query(o,cb){cb(null,{server:map?'Host Map':'DNS',answers:a.map(value=>({value,type:'A'}))})}},
    $httpClient:{get(o,cb){
      calls.push(o.url);
      if(o.url.startsWith('https:'))return cb(null,{status:200},'127.0.0.1\n104.16.3.3#EU');
      tasks.push({at:time+(o.url.includes(ips[0])?300:60),cb:()=>cb(fail,{status:403,headers:{'Cf-Ray':'ok'}})});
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
