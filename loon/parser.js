// SPDX-License-Identifier: AGPL-3.0-only
// Loon resource parser. Never send the subscription or credentials to a source.
(function () {
  const input = $resource;
  const opts = $argument || {};
  const domain = String(opts.domain || '').trim().toLowerCase();
  const limit = [2,4,6,8].includes(Number(opts.limit)) ? Number(opts.limit) : 4;
  const files = {dustinwin:'bestcf', cmcc:'cmcc', cucc:'cucc', ctcc:'ctcc'};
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

  const pool=[];
  function add(ip) {
    if(pool.length<limit && allowed(ip) && !pool.includes(ip)) pool.push(ip);
  }
  let finished=false;
  function publish(){
    if(finished) return;
    finished=true;
    const nodes=pool.map(ip=>'CFIS-'+domain+'-'+ip+' = '+prefix+ip+tail);
    $done(nodes.length ? input.trimEnd()+'\n'+nodes.join('\n')+'\n' : input);
  }
  // Never redirect a non-CF endpoint solely on a third-party recommendation.
  try {
    $dns.query({domain,host:domain,type:'A',timeout:2000},(err,r)=>{
      if(err || !r || !Array.isArray(r.answers)) return publish();
      const ips=r.answers.filter(a=>a.type==='A').map(a=>a.value);
      if(!ips.length || !ips.every(allowed)) return publish();
      ips.forEach(add);
      if(pool.length>=limit || !Object.prototype.hasOwnProperty.call(files,opts.source)) return publish();
      const url='https://raw.githubusercontent.com/DustinWin/BestCF/bestcf/'+files[opts.source]+'-ip.txt';
      try {
        $httpClient.get({url,timeout:2500,node:'DIRECT',insecure:false,
          'auto-cookie':false,'auto-redirect':false},(e,res,b)=>{
          if(!e && res && res.status===200 && typeof b==='string' && b.length<=65536)
            b.split(/\r?\n/).slice(0,512).forEach(line=>add(line.split('#')[0].trim()));
          publish();
        });
      } catch(e){publish();}
    });
  } catch(e){publish();}
})();
