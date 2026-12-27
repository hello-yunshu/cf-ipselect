// SPDX-License-Identifier: AGPL-3.0-only
// Read-only diagnostic. Run locally with a domain as the script argument.
(function(){
  const arg=typeof $argument==='undefined'?'':$argument;
  const domain=String(typeof arg==='string'?arg:(arg && arg.domain)||'').trim().toLowerCase();
  if(!/^[a-z0-9.-]{1,253}$/.test(domain)){
    console.log('请提供优选域名');
    return $done();
  }
  const labels={parser:'订阅解析',timer:'定时测速',network:'网络切换测速'};
  const events=[];
  for(const third of [false,true]){
    for(const type of Object.keys(labels)){
      const key='cfis.host.4.'+domain+'.'+third+'.last.'+type;
      try{
        const event=JSON.parse($persistentStore.read(key));
        if(!event || !Number.isFinite(event.time))continue;
        events.push({time:event.time,line:new Date(event.time).toISOString()+' '+labels[type]+
          (third?'（含第三方）':'（仅 DNS）')+' '+(event.ips && event.ips.length?event.ips.join(', '):event.ip||'未选出地址')+
          (Number.isFinite(event.ms)?' '+event.ms+' ms':'')+(event.cached?' 缓存复用':'')});
      }catch(_){}
    }
  }
  console.log(events.sort((a,b)=>b.time-a.time).map(x=>x.line).join('\n')||'暂无执行记录');
  $done();
})();
