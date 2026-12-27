// SPDX-License-Identifier: AGPL-3.0-only
// Read-only diagnostic. Run locally with a domain as the script argument.
(function(){
  let arg=typeof $argument==='undefined'?'':$argument;
  if(typeof arg==='string' && arg.trim().startsWith('{')){
    try{arg=JSON.parse(arg);}catch(_){arg=null;}
  }
  const domain=String(typeof arg==='string'?arg:(arg && arg.domain)||'').trim().toLowerCase();
  if(!/^[a-z0-9.-]{1,253}$/.test(domain)){
    console.log('请提供优选域名');
    return $done();
  }
  function read(key){
    try{return JSON.parse($persistentStore.read(key));}catch(_){return null;}
  }
  const valid=e=>e && Number.isFinite(e.time) && e.time>0 && e.time<8640000000000000;
  const pad=n=>String(n).padStart(2,'0');
  function stamp(time){
    const d=new Date(time);
    return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')+' '+
      [d.getHours(),d.getMinutes(),d.getSeconds()].map(pad).join(':');
  }
  function duration(ms){
    const s=Math.floor(ms/1000);
    return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(pad).join(':');
  }
  function result(e){
    const ips=Array.isArray(e.ips) && e.ips.length?e.ips.join(', '):e.ip;
    return (e.third?'（含第三方）':'（仅 DNS）')+
      (e.skipped?'已跳过':ips||'未选出地址')+
      (Number.isFinite(e.ms)?' '+e.ms+' ms':'')+(e.cached?' 缓存复用':'');
  }
  const saved=read('cfis.history.1.'+domain);
  const history=Array.isArray(saved)?saved.filter(valid).sort((a,b)=>b.time-a.time).slice(0,20):[];
  const labels={parser:'订阅解析',timer:'定时测速',network:'网络切换测速'};
  const events=[];
  for(const third of [false,true]){
    for(const type of Object.keys(labels)){
      if(type==='parser' && history.length)continue;
      const e=read('cfis.host.4.'+domain+'.'+third+'.last.'+type);
      if(valid(e))events.push({time:e.time,line:stamp(e.time)+' '+labels[type]+result({...e,third})});
    }
  }
  const lines=[];
  if(history.length){
    lines.push('订阅解析 '+history.length+' 次 · 设备本地时间 · 含手动刷新和预览');
    // Only a trusted runtime observation can establish a session boundary.
    const start=arg && arg.startedAt;
    const known=Number.isSafeInteger(start) && start>=1000000000000 && start<=Date.now();
    if(known)lines.push('本次 Loon 启动 '+stamp(start));
    const gaps=[];
    history.forEach((e,i)=>{
      const older=history[i+1];
      if(older && (!known || older.time>=start) && e.time>older.time)
        gaps.push(e.time-older.time);
    });
    gaps.sort((a,b)=>a-b);
    const mid=Math.floor(gaps.length/2);
    const median=gaps.length>=4?(gaps[mid]+gaps[gaps.length-1-mid])/2:null;
    if(median)lines.push('观察间隔中位数 '+duration(median)+'（不代表自动更新周期）');
    history.forEach((e,i)=>{
      const older=history[i+1];
      const gap=older?' 距上次 '+duration(e.time-older.time):'';
      let note='';
      if(known && e.time<start)note=' [本次启动前]';
      else if(known && older && older.time<start)note=' [跨本次启动，不计入统计]';
      else if(median && older && e.time-older.time>median*2)note=' [间隔偏长，原因未知]';
      lines.push(stamp(e.time)+gap+note+' 订阅解析'+result(e));
    });
  }
  events.sort((a,b)=>b.time-a.time).forEach(e=>lines.push(e.line));
  console.log(lines.join('\n')||'暂无执行记录');
  $done();
})();
