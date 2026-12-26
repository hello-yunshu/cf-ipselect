// SPDX-License-Identifier: AGPL-3.0-only
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('loon/parser.js','utf8');
const input = fs.readFileSync('tests/cloud','utf8');
const ip='162.159.140.220';
function parse({text=input,ips=[ip],args={},status=200,body='',fail=false}={}) {
  const calls=[], results=[];
  vm.runInNewContext(src,{
    $resource:text,$argument:{domain:'speed.cloudflare.com',...args},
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
    const {out,calls}=parse({ips,args:{source:'cmcc'}});
    assert.equal(out,input);assert.equal(calls.length,0);
  }
});
test('source is opt-in, bounded, deduplicated and receives no credentials',()=>{
  const body=[ip,'192.0.2.1','104.16.1.2:80','104.17.2.3#tag','104.16.1.4'].join('\n');
  const {out,calls}=parse({args:{source:'cmcc',limit:2},body});
  assert.equal(calls[0].url,'https://raw.githubusercontent.com/DustinWin/BestCF/bestcf/cmcc-ip.txt');
  assert.equal(calls[0].insecure,false);
  assert.equal(calls[0]['auto-redirect'],false);
  assert.doesNotMatch(JSON.stringify(calls),/cloudflare.com|00000000/);
  assert.equal(out.trim().split('\n').length,3);
  assert.match(out,/104\.17\.2\.3/);
});
test('network failure, invalid source and oversized body keep DNS candidates',()=>{
  for(const opt of [{fail:true},{status:500},{body:'104.16.0.1\n'+'x'.repeat(65536)}])
    assert.equal(parse({args:{source:'dustinwin'},...opt}).out,parse().out);
  assert.equal(parse({args:{source:'https://example.com'}}).calls.length,0);
});
