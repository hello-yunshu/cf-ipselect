// SPDX-License-Identifier: AGPL-3.0-only
// Loon resource parser. Never send the subscription or credentials to a source.
(function () {
  const input = $resource;
  const opts = $argument || {};
  const domain = String(opts.domain || '').trim().toLowerCase();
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
  const lines = input.split(/\r?\n/);
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)
      || lines.some(l=>/^\s*(?:\[|CFIS-)/i.test(l))) return $done(input);
  // Only copy a single explicitly identified TLS template. Preserve raw fields.
  const matches = lines.map(l=>l.match(/^\s*[^=]+?=\s*((?:vless|vmess|trojan)\s*,)\s*([^,]+)(,.*)$/i))
    .filter(m=>m && m[2].trim().toLowerCase()===domain);
  if(matches.length!==1) return $done(input);
  const [,prefix,,tail] = matches[0];
  const tokens = tail.split(',').map(s=>s.trim().toLowerCase());
  function field(k) {
    const a=tokens.filter(s=>s.startsWith(k+'='));
    return a.length===1 ? a[0].slice(k.length+1) : '';
  }
  if(tokens[1]!=='443' || field('transport')!=='ws' || field('host')!==domain
    || field('tls-name')!==domain || (!/^trojan/i.test(prefix) && field('over-tls')!=='true')
    || /skip-cert-verify/i.test(tail) && field('skip-cert-verify')!=='false'
    || /(?:reality|insecure|[\r\n])|["'][^"']*,[^"']*["']/i.test(tail)) return $done(input);

  const pick = (key,values) => values.includes(Number(opts[key])) ? Number(opts[key]) : values[0];
  const presets = {智能:[8,3,6],节能:[4,6,12],性能:[12,1,3]};
  const [limit,rotation,ttl] = opts.mode==='自定义' || !opts.mode ?
    [pick('limit',[8,2,4,6,12,16]),pick('poolHours',[3,1,6,12]),pick('cacheHours',[6,3,12,24])] :
    presets[opts.mode] || presets.智能;
  const timeout=pick('timeout',[2500,1500,3000,4000]);
  const concurrency=pick('parallel',[3,1,2,4]);
  const stale=pick('stale',[72,0,24,48]);
  const raw='https://raw.githubusercontent.com/';
  const dw=raw+'DustinWin/BestCF/bestcf/';
  const sources={
    dustinwin:dw+'bestcf-ip.txt',cmcc:dw+'cmcc-ip.txt',cucc:dw+'cucc-ip.txt',ctcc:dw+'ctcc-ip.txt',
    ipdb:'https://ipdb.api.030101.xyz/?type=bestcfv4',
    lancelot:raw+'LancelotRar/best-cf-ips/main/best-cf-ip-scanned-top100.txt',
    svip:raw+'svip-s/cloudflare_ip/main/best_ips.txt'
  };
  const enabled=k=>opts[k]===true || opts[k]==='true' || (opts[k]==null && opts.source===k);
  const queue=Object.keys(sources).filter(enabled);
  const now=Date.now(), hour=3600000, epoch=Math.floor(now/(rotation*hour));
  const groups=[];
  let finished=false, timer;
  function publish(){
    if(finished)return;
    finished=true;
    if(timer)clearTimeout(timer);
    const pool=[];
    // Round robin, DNS first. Do not let the fastest HTTP response win every slot.
    for(let i=0;i<64 && pool.length<limit;i++){
      for(const g of groups){
        if(!g)continue;
        while(g.length && pool.includes(g[0]))g.shift();
        if(g.length)pool.push(g.shift());
        if(pool.length===limit)break;
      }
    }
    const nodes=pool.map(ip=>'CFIS-'+domain+'-'+ip+' = '+prefix+ip+tail);
    $done(nodes.length ? input.trimEnd()+'\n'+nodes.join('\n')+'\n' : input);
  }
  function rotate(ips){
    const start=ips.length>limit ? (epoch*limit)%ips.length : 0;
    return ips.slice(start).concat(ips.slice(0,start));
  }
  function sample(){
    return ranges.map((_,i)=>{
      const [base,bits]=ranges[(epoch+i)%ranges.length].split('/');
      const n=number(base)+1+((epoch*7919+i*101)% (2**(32-bits)-2));
      return [24,16,8,0].map(s=>(n>>>s)&255).join('.');
    });
  }
  function fetchSources(){
    const offset=groups.length;
    let next=0,active=0;
    function pump(){
      if(finished)return;
      while(active<concurrency && next<queue.length){
        const index=next++, id=queue[index], key='cfis.v2.'+id;
        let cached=[], age=Infinity;
        try{
          const data=JSON.parse($persistentStore.read(key));
          if(data && Array.isArray(data.ips) && Number.isFinite(data.at) && data.at<=now){
            cached=data.ips.slice(0,64).filter(ip=>typeof ip==='string' && allowed(ip));
            age=(now-data.at)/hour;
          }
        }catch(_){}
        if(cached.length && age<ttl){
          groups[offset+index]=rotate(cached);
          continue;
        }
        if(cached.length && age<stale)groups[offset+index]=rotate(cached);
        active++;
        let returned=false;
        function receive(e,res,b){
          if(finished || returned)return;
          returned=true;
          if(!e && res && res.status===200 && typeof b==='string' && b.length<=65536){
            const ips=[];
            for(const line of b.split(/\r?\n/,512)){
              const ip=line.split('#')[0].trim();
              if(allowed(ip) && !ips.includes(ip))ips.push(ip);
              if(ips.length===64)break;
            }
            if(ips.length){
              try{$persistentStore.write(JSON.stringify({at:now,ips}),key);}catch(_){}
              groups[offset+index]=rotate(ips);
            }
          }
          active--;
          pump();
        }
        try{
          $httpClient.get({url:sources[id],timeout,node:'DIRECT',insecure:false,
            'auto-cookie':false,'auto-redirect':false},receive);
        }catch(e){receive(e);}
      }
      if(!active)publish();
    }
    pump();
  }
  if(typeof setTimeout==='function')timer=setTimeout(publish,7200);
  function resolve(retry){
   try{
    $dns.query({domain,host:domain,type:'A',timeout:2000},(err,r)=>{
      if(finished)return;
      if(err || !r || !Array.isArray(r.answers) || !r.answers.length)return retry ? resolve(false) : publish();
      const ips=r.answers.filter(a=>a.type==='A').map(a=>a.value);
      if(!ips.length || !ips.every(allowed))return publish();
      groups.push([...new Set(ips)].sort());
      if(enabled('official'))groups.push(sample());
      fetchSources();
    });
   }catch(e){publish();}
  }
  resolve(true);
})();
