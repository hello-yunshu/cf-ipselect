// SPDX-License-Identifier: AGPL-3.0-only
(function(){
  const group='CFISSmart', key='cfis.scheduler.v2.';
  const args=typeof $argument==='undefined'?{}:$argument;
  const network=args==='network';
  const num=(k,values)=>values.includes(Number(args[k]))?Number(args[k]):values[0];
  const threshold=num('threshold',[1500,800,2500,3500]);
  const tolerance=num('tolerance',[80,30,50,150]);
  const full=num('full',[24,6,12,48])*3600000;
  const read=k=>$persistentStore.read(key+k);
  const write=(k,v)=>$persistentStore.write(String(v),key+k);
  const now=Date.now(), token=now+'-'+Math.random();
  const age=now-Number(String(read('lock')).split('-')[0]);
  if(!network && age>=0 && age<65000 && read('lock'))return $done();
  if(!write('lock',token))return $done();
  let done=false;
  const owns=()=>!done && read('lock')===token;
  function end(msg){
    if(done)return;
    if(owns())write('lock','');
    done=true;
    clearTimeout(timer);
    console.log('CF-IPSelect '+msg);
    $done();
  }
  const timer=setTimeout(()=>end('deadline'),network?55000:44000);
  function test(name,cb){
    if(!owns())return end('superseded');
    const t=Date.now();
    $httpClient.get({url:'https://www.gstatic.com/generate_204',node:name,
      timeout:4000,insecure:false,'auto-cookie':false,'auto-redirect':false,
      headers:{'Cache-Control':'no-cache'}},(e,r)=>{
      if(!owns())return end('superseded');
      cb(!e && r && r.status===204 ? Date.now()-t : Infinity);
    });
  }
  function list(cb){
    $config.getSubPolicies(group,s=>{
      if(!owns())return end('superseded');
      let nodes;
      try{nodes=JSON.parse(s).map(n=>n.type==='node'?n.name:'');}
      catch(_){return end('missing group');}
      const re=/^CFIS-([a-z0-9.-]+)-(?:\d{1,3}\.){3}\d{1,3}$/;
      if(!nodes.length || nodes.length>16 || nodes.some(n=>!re.test(n))
        || new Set(nodes.map(n=>n.match(re)[1])).size!==1)return end('invalid pool');
      cb(nodes,$config.getSelectedPolicy(group));
    });
  }
  function run(nodes,current){
    if(current && !nodes.includes(current))return end('unmanaged selection');
    const stamp=Date.now()-Number(read('full'));
    const identity=nodes.slice().sort().join(',');
    const reusable=!network && args.reuse!==false && stamp>=0 && stamp<full && read('pool')===identity;
    function scan(currentMs){
      if(reusable && currentMs<=threshold)return end('reuse');
      let pending=nodes.filter(n=>n!==current), active=0;
      let best=current, ms=currentMs;
      function next(){
        if(!owns())return end('superseded');
        while(active<3 && pending.length){
          const name=pending.shift();
          active++;
          test(name,t=>{
            if(t<ms){best=name;ms=t;}
            active--;
            next();
          });
        }
        if(active)return;
        if(!isFinite(ms))return end('all failed');
        if(current && currentMs-ms<tolerance)best=current;
        test(best,verified=>{
          if(!isFinite(verified))return end('recheck failed');
          if(best!==current && currentMs-verified<tolerance)return end('unstable');
          list((fresh,selected)=>{
            if(fresh.slice().sort().join(',')!==identity || selected!==current)return end('group changed');
            if(best!==current && !$config.setSelectPolicy(group,best))return end('selection rejected');
            write('pool',identity);
            write('full',Date.now());
            end(best===current?'retained':'selected');
          });
        });
      }
      next();
    }
    if(current)test(current,scan);else scan(Infinity);
  }
  if(network)setTimeout(()=>{if(owns())list(run);else end('superseded');},10000);
  else list(run);
})();
