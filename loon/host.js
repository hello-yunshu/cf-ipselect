// SPDX-License-Identifier: AGPL-3.0-only
// Loon resource parser. Never send the subscription or credentials to a source.
(function () {
  const background = typeof $resource !== 'string';
  const input = background ? 'cfis' : $resource;
  const opts = $argument || {};

  // https://www.cloudflare.com/ips-v4 . Unknown ranges are excluded.
  const ranges = ['173.245.48.0/20','103.21.244.0/22','103.22.200.0/22',
    '103.31.4.0/22','141.101.64.0/18','108.162.192.0/18','190.93.240.0/20',
    '188.114.96.0/20','197.234.240.0/22','198.41.128.0/17','162.158.0.0/15',
    '104.16.0.0/13','104.24.0.0/14','172.64.0.0/13','131.0.72.0/22'];
  function number(s) {
    if (!/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(s)) return -1;
    return s.split('.').reduce((v,n)=> v<0 || +n>255 ? -1 : v*256 + +n,0);
  }
  function allowed(ip) {
    const n = number(ip);
    return n >= 0 && ranges.some(cidr=>{
      const [base,bits] = cidr.split('/');
      return n >= number(base) && n < number(base)+Math.pow(2,32-bits);
    });
  }
  const marker='[Proxy]\nCFIS-备用-仅承载映射 = http,127.0.0.1,1\n';
  // Accept only the legacy token or the exact subscription-first template.
  const body=input.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim();
  if(body!=='cfis' && body!==marker.trim())return $done(input);
  const validDomain=/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  const domains=[...new Set(String(opts.domain||'').toLowerCase()
    .split(/[\s,，;；]+/).filter(x=>validDomain.test(x)))].slice(0,3);
  if(!domains.length)return background?$done():$done(marker);
  const limit=[2,3].includes(+opts.count)?+opts.count:1;
  let remaining=domains.length,notified=false;
  const rows=[];
  const started=Date.now();
  // Timestamp at entry so differences do not include variable measurement latency.
  function record(domain,result){
    const key='cfis.history.1.'+domain;
    let list=[];
    try{
      const saved=JSON.parse($persistentStore.read(key));
      if(Array.isArray(saved))list=saved.filter(x=>x && Number.isFinite(x.time));
    }catch(_){}
    list.push({...result,time:started,third:opts.thirdParty===true || opts.thirdParty==='true'});
    list.sort((a,b)=>b.time-a.time);
    try{$persistentStore.write(JSON.stringify(list.slice(0,20)),key);}catch(_){}
  }
  domains.forEach((domain,index)=>{
    let complete=false;
    run(domain,(line,result)=>{
      if(complete)return;
      complete=true;
      if(!background)record(domain,result||{skipped:true});
      if(line)rows[index]=line;
      if(--remaining)return;
      if(background)return $done();
      const lines=rows.filter(Boolean);
      $done((lines.length?'[Host]\n'+lines.join('\n')+'\n':'')+marker);
    });
  });
  function run(domain,done){
    const third=opts.thirdParty===true || opts.thirdParty==='true';
    const key='cfis.host.4.'+domain+'.'+third;
    const size=opts.mode==='节能'?3:opts.mode==='性能'?9:6;
    let validatedAt=Date.now(), closed=false, old={}, pool=[], dns=[];
    try{old=JSON.parse($persistentStore.read(key))||{};}catch(_){}
    if(!(old.at<=Date.now() && Date.now()-old.at<86400000 && allowed(old.ip)))old={};
    // Only the parser publishes Host. Background jobs never overwrite its DNS evidence.
    // Local cache discriminator only. Never persist or send the SSID itself.
    function networkId(){
      try{
        const ssid=JSON.parse($config.getConfig()).ssid;
        if(typeof ssid!=='string' || !ssid.trim())return 0;
        let id=5381;
        for(let i=0;i<ssid.length;i++)id=(Math.imul(id,33)^ssid.charCodeAt(i))>>>0;
        return id||1;
      }catch(_){return 0;}
    }
    const net=networkId();
    // Bound persistent storage even on devices that join many networks.
    const cacheKey=key+'.next.'+size+'.'+(net%16)+'.'+limit;
    const prior=old.net===net?old.ip:undefined;
    const interval=([15,30,60,180,360,720,1440].includes(+opts.minutes)?+opts.minutes:60)*60000;
    const changed=background && opts.network===true && opts.timer===undefined;
    // Network changes invalidate in-flight work across presets for this hostname.
    const generationKey='cfis.generation.'+domain;
    const generation=()=>String($persistentStore.read(generationKey)||'');
    let epoch;
    try{
      if(changed && !$persistentStore.write(Date.now()+'-'+Math.random(),generationKey))return done();
      epoch=generation();
    }catch(_){return done();}
    function current(){
      try{return generation()===epoch;}catch(_){return false;}
    }
    let next={};
    try{next=JSON.parse($persistentStore.read(cacheKey))||{};}catch(_){}
    const fresh=next.net===net && next.epoch===epoch && next.measured<=Date.now() && Date.now()-next.measured<interval;
    // Check the pending winner first; after publication, check the active mapping.
    const health=background && !changed && fresh && opts.mode!=='节能' &&
      Date.now()-next.measured>=600000 && (next.ip || prior);
    if(background){
      if(!changed && (opts.timer!==true || (fresh && !health)))return done();
      if(changed){try{$persistentStore.write('',cacheKey);}catch(_){return done();}}
    }
    const noticeKey=key+'.reminder';
    function remind(ip){
      if(notified || opts.remind!==true || !ip || ip===old.ip)return;
      try{
        const last=JSON.parse($persistentStore.read(noticeKey)||'{}');
        const age=Date.now()-last.time;
        if(age>=0 && age<1800000)return;
        $notification.post('CF-IPSelect','新优选结果待应用','请刷新独立优选订阅以应用新结果。');
        notified=true;
        $persistentStore.write(JSON.stringify({time:Date.now()}),noticeKey);
      }catch(_){} // Notifications must not affect measurements or publication.
    }
    const tolerance=80;
    let cached=false, winner=null;
    const ranked=[];
    function latency(ip){
      return winner && winner.ip===ip ? winner.t : undefined;
    }
    function finish(ip){
      if(closed)return;
      closed=true;
      clearTimeout(timer);
      if(!current() || networkId()!==net)return done();
      const ips=ip?[...new Set([ip,...ranked.map(x=>x.ip)])].slice(0,limit):[];
      // Record parser execution separately from the age of DNS evidence.
      const event=background?(changed?'network':'timer'):'parser';
      const result={ip:ip||null,ips,cached,ms:latency(ip)};
      try{
        $persistentStore.write(JSON.stringify({time:Date.now(),...result}),
          key+'.last.'+event);
      }catch(_){}
      if(background){
        if(ip && pool.includes(ip)){
          try{
            const pending={net,epoch,measured:Date.now(),ip,ips,dns,ms:latency(ip)};
            if($persistentStore.write(JSON.stringify(pending),cacheKey))remind(ip);
          }catch(_){}
        }
        return done();
      }
      if(ip && pool.includes(ip)){
        // A full parser run counts toward the timer interval. Reuse never resets it.
        if(cached || opts.timer===true){
          const measured=cached?next.measured:Date.now();
          try{$persistentStore.write(JSON.stringify({net,epoch,measured}),cacheKey);}catch(_){}
        }
        try{$persistentStore.write(JSON.stringify({net,at:validatedAt,ip,ips,dns}),key);}catch(_){}
        const value=ips.length>1?'"'+ips.join(',')+'"':ip;
        return done(domain+' = '+value,result);
      }
      done(null,result);
    }
    const timer=setTimeout(()=>finish(winner && winner.ip),changed?20000:12000);
    function add(ip){
      if(typeof ip==='string' && allowed(ip) && !pool.includes(ip) && pool.length<size)pool.push(ip);
    }
    // Cleartext, unauthenticated edge timing only. No user hostname, path or cookies.
    function ping(ip,cb){
      if(closed || !current())return finish(null);
      const start=Date.now();
      $httpClient.get({node:'DIRECT',url:'http://'+ip+'/cdn-cgi/trace',timeout:1800,
        'auto-cookie':false,'auto-redirect':false,headers:{'Cache-Control':'no-cache'}},(err,r)=>{
        if(closed || !current())return finish(null);
        const h=r && r.headers || {};
        const ray=Object.keys(h).some(k=>k.toLowerCase()==='cf-ray' && h[k]);
        cb(!err && ray && [200,403].includes(r.status)?Date.now()-start:Infinity);
      });
    }
    function measure(){
      if(closed)return;
      if(!current())return finish(null);
      if(!pool.length)return finish(null);
      const pending=pool.slice(), results=[];
      let active=0;
      function step(){
        if(closed)return;
        if(pending.length){
          const ip=pending.shift();
          active++;
          return ping(ip,t=>{active--;if(isFinite(t))results.push({ip,t});step();});
        }
        if(active)return;
        // The slower of two samples determines rank. The first is a lower bound.
        const cost=x=>x.t-(x.ip===prior?tolerance:0);
        const compare=(a,b)=>cost(a)-cost(b) || Number(b.ip===prior)-Number(a.ip===prior);
        results.sort(compare);
        function confirm(){
          const candidate=results.shift();
          if(!candidate || (ranked.length===limit && compare(candidate,ranked[limit-1])>=0))
            return finish(winner && winner.ip);
          ping(candidate.ip,t=>{
            if(isFinite(t)){
              candidate.t=Math.max(candidate.t,t);
              ranked.push(candidate);
              ranked.sort(compare);
              if(ranked.length>limit)ranked.pop();
              winner=ranked[0];
            }
            confirm();
          });
        }
        confirm();
      }
      const workers=Math.min(Math.floor(3/domains.length),pending.length);
      for(let i=0;i<workers;i++)step();
    }
    function resolve(retry,doh=false){
      if(closed)return;
      if(!current())return finish(null);
      const query=doh ? {domain,protocol:'doh',server:'https://cloudflare-dns.com/dns-query',timeout:3000}
        : {domain,timeout:1600};
      $dns.query(query,(e,r)=>{
        if(closed || !current())return finish(null);
        const a=!e && r && Array.isArray(r.answers)?r.answers.filter(x=>x.type==='A').map(x=>x.value):[];
        if(!a.length)return retry?resolve(false):finish(null);
        if(!doh && opts.doh===true && r.server!=='Host Map' &&
           !/(^|[.])(lan|local|internal|localhost|home|corp|arpa|test|invalid|example|onion)$/.test(domain) &&
           !/^[0-9.]+$/.test(domain) &&
           a.every(ip=>typeof ip==='string' && number(ip)>=number('198.18.0.0') && number(ip)<number('198.20.0.0')))
          return resolve(false,true);
        if(doh && r.server!==query.server)return finish(null);
        if(!a.every(allowed))return finish(null);
        // Never treat a previous mapping as fresh DNS authority.
        if(r.server==='Host Map'){
          // A source switch changes the cache key. Only reuse original DNS evidence.
          const matches=x=>x && Array.isArray(x.dns) && x.dns.every(allowed) &&
            Number.isFinite(x.at) && x.at<=Date.now() && Date.now()-x.at<86400000 &&
            a.every(ip=>ip===x.ip || (Array.isArray(x.ips) && x.ips.includes(ip)));
          let evidence=old;
          if(!matches(evidence)){
            try{evidence=JSON.parse($persistentStore.read('cfis.host.4.'+domain+'.'+(!third)));}
            catch(_){return finish(null);}
          }
          if(!matches(evidence))return finish(null);
          dns=evidence.dns;
          validatedAt=evidence.at;
        }else dns=a;
        dns=dns.slice(0,size);
        dns.forEach(add);
        if(!pool.length)return finish(null);
        if(health){
          const valid=typeof health==='string' && allowed(health) && (third || dns.includes(health)) &&
            (!next.ip || (Array.isArray(next.dns) && next.dns.some(x=>dns.includes(x))));
          if(!valid)return collect();
          return ping(health,t=>{
            if(isFinite(t)){
              // Leave the full comparison deadline and the pending result untouched.
              closed=true;
              clearTimeout(timer);
              return done();
            }
            if(networkId()!==net)return finish(null);
            try{$persistentStore.write('',cacheKey);}catch(_){}
            const index=pool.indexOf(health);
            if(index>=0)pool.splice(index,1);
            collect(health);
          });
        }
        if(!background && (opts.timer===true || opts.network===true) && fresh &&
          typeof next.ip==='string' && allowed(next.ip) && (third || dns.includes(next.ip)) &&
          Array.isArray(next.dns) && next.dns.some(x=>dns.includes(x))){
          if(limit>1){
            if(Date.now()-next.measured>=120000 || !Array.isArray(next.ips) ||
              next.ips[0]!==next.ip || next.ips.length>limit ||
              !next.ips.every(ip=>typeof ip==='string' && allowed(ip) && (third || dns.includes(ip))))return collect();
            next.ips.forEach(ip=>ranked.push({ip}));
          }
          const publish=ms=>{
            winner={ip:next.ip,t:ms};
            if(!pool.includes(next.ip))pool.push(next.ip);
            cached=true;
            finish(next.ip);
          };
          if(Date.now()-next.measured<120000)return publish(next.ms);
          return ping(next.ip,t=>{
            if(isFinite(t)){
              if(!Number.isFinite(next.ms) || t<=next.ms+tolerance)return publish(t);
              // A reachable but degraded address can still compete in a full run.
              try{$persistentStore.write('',cacheKey);}catch(_){}
              return collect();
            }
            // Do not repeatedly retry an unreachable cached winner.
            try{$persistentStore.write('',cacheKey);}catch(_){}
            const index=pool.indexOf(next.ip);
            if(index>=0)pool.splice(index,1);
            collect(next.ip);
          });
        }
        collect();
      });
    }
    function collect(excluded){
      if(closed || !current())return finish(null);
      if(!third)return measure();
      if(prior!==excluded)add(prior);
      if(pool.length>=size)return measure();
      $httpClient.get({node:'DIRECT',url:'https://raw.githubusercontent.com/DustinWin/BestCF/bestcf/bestcf-ip.txt',
        timeout:2200,insecure:false,'auto-cookie':false,'auto-redirect':false},(err,res,b)=>{
        if(closed || !current())return finish(null);
        if(!err && res && res.status===200 && typeof b==='string' && b.length<=65536)
          b.split(/\r?\n/,256).forEach(line=>{
            const ip=line.split('#')[0].trim();
            if(ip!==excluded)add(ip);
          });
        measure();
      });
    }
    if(changed)setTimeout(()=>resolve(true),8000);else resolve(true);
  }
})();
