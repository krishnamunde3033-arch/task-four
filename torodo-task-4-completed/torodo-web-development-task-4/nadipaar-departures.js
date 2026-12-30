/* Nadipaar Ferry Co-operative — embeddable departures board. No dependencies. */
(function () {
  'use strict';
  if (window.customElements.get('nadipaar-departures')) return;

  const STRINGS = {
    full: { title:'Next boats', region:'Next boats from {jetty}', now:'Now', to:'to {place}', pier:'Pier {pier}', on_time:'On time', delayed:'Delayed {n} min', boarding:'Boarding', cancelled:'Cancelled', due:'Due', in_min:'in {n} min', warning:'Warning', loading:'Loading departures...', stale:'Times may be out of date. Last updated {time}.', empty:'No more boats today.', first_tomorrow:'First boat tomorrow: {time}', error:'Departures are not available right now. Please check the notice board at the jetty.' },
    short: { title:'Boats', region:'Boats from {jetty}', now:'Now', to:'{place}', pier:'P{pier}', on_time:'On time', delayed:'+{n} min', boarding:'Board now', cancelled:'No boat', due:'Leaving', in_min:'{n} min', warning:'Warning', loading:'Loading...', stale:'Old times from {time}.', empty:'No more boats.', first_tomorrow:'Tomorrow: {time}', error:'No times right now. See the board at the jetty.' }
  };

  class NadipaarDepartures extends HTMLElement {
    static get observedAttributes() { return ['src','limit','labels','now','refresh']; }
    constructor() {
      super();
      this.attachShadow({mode:'open'});
      this._data = null; this._abort = null; this._refreshTimer = null; this._countTimer = null;
      this._lastState = ''; this._lastAlertKey = ''; this._connected = false;
      this._build();
    }
    _build() {
      const style = document.createElement('style');
      style.textContent = `
        :host{display:block;min-width:0;color:var(--nadipaar-text,#1f1630)}
        .wrap{box-sizing:border-box;container-type:inline-size;width:100%;font-family:var(--nadipaar-font,system-ui,"Segoe UI",Roboto,"Noto Sans",sans-serif);font-size:var(--nadipaar-font-size,16px);line-height:1.35;color:var(--nadipaar-text,#1f1630);text-align:left;white-space:normal;letter-spacing:normal;font-weight:400;background:var(--nadipaar-bg,#fff);border:1px solid #d9d0e0;border-radius:var(--nadipaar-radius,12px);overflow:hidden}
        *{box-sizing:border-box}.header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px;background:var(--nadipaar-accent,#3b1f4a);color:var(--nadipaar-accent-text,#fff)}
        .eyebrow{font-size:11px;line-height:1.2;opacity:.88;margin-bottom:3px}.jetty{font-size:17px;font-weight:700;overflow-wrap:anywhere}.clockbox{text-align:right;flex:none}.clock{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
        .alerts{padding:0 12px}.alert{margin-top:12px;padding:9px 11px;border:1px solid #d9d0e0;border-radius:8px;background:#efe6f5;color:#30233a;font-size:13px;overflow-wrap:anywhere}.alert.warning{background:#fff4d6;border-color:#e6cf8a;color:#3b2a00}.warning-label{font-weight:700;margin-right:5px}
        .message{margin:12px;padding:11px 12px;border-radius:8px;font-size:14px;overflow-wrap:anywhere}.message.error{background:#fde2df;color:#7d1a10}.message.stale{background:#fff4d6;color:#3b2a00}.message.empty{background:#efe6f5;color:#30233a}
        ol{list-style:none;margin:0;padding:0}.row{display:grid;grid-template-columns:76px minmax(0,1fr) auto;gap:12px;align-items:center;padding:13px 14px;border-top:1px solid #d9d0e0;min-width:0}.timecol{min-width:0}.time{display:block;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--nadipaar-text,#1f1630);text-decoration:none}.scheduled{font-size:12px;color:var(--nadipaar-muted,#5d5468)}.destination{font-size:15px;font-weight:650;overflow-wrap:anywhere}.cancelled .destination{text-decoration:line-through;opacity:.72}.route{font-size:12px;color:var(--nadipaar-muted,#5d5468);margin-top:3px;overflow-wrap:anywhere}.pier{margin-left:7px}.statuscol{text-align:right;min-width:78px}.status{display:inline-block;padding:4px 9px;border-radius:99px;font-size:12px;line-height:14px;font-weight:650;white-space:nowrap}.status.on-time{background:#1e7a46;color:#fff}.status.delayed{background:#f2c14e;color:#3b2a00}.status.boarding{background:#5b3470;color:#fff}.status.cancelled{background:#b3261e;color:#fff}.countdown{font-size:12px;color:var(--nadipaar-muted,#5d5468);margin-top:4px}.live{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
        @container (max-width:299px){.row{grid-template-columns:64px minmax(0,1fr);gap:9px}.statuscol{grid-column:2;text-align:left;display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}.countdown{margin-top:0}.header{padding:13px}.jetty{font-size:15px}}
      `;
      const wrap = document.createElement('div'); wrap.className = 'wrap';
      const section = document.createElement('section'); section.setAttribute('aria-label','Next boats');
      const header = document.createElement('header'); header.className='header'; header.setAttribute('part','header');
      const left = document.createElement('div');
      this._title = document.createElement('div'); this._title.className='eyebrow';
      this._jetty = document.createElement('div'); this._jetty.className='jetty';
      left.append(this._title,this._jetty);
      const clockbox = document.createElement('div'); clockbox.className='clockbox';
      const nowLabel = document.createElement('div'); nowLabel.className='eyebrow';
      this._clock = document.createElement('div'); this._clock.className='clock'; this._clock.setAttribute('part','clock');
      clockbox.append(nowLabel,this._clock); header.append(left,clockbox);
      this._alerts = document.createElement('div'); this._alerts.className='alerts';
      this._message = document.createElement('div'); this._message.className='message'; this._message.setAttribute('part','message'); this._message.hidden=true;
      this._list = document.createElement('ol'); this._list.setAttribute('aria-label','Departures');
      this._live = document.createElement('div'); this._live.className='live'; this._live.setAttribute('aria-live','polite'); this._live.setAttribute('aria-atomic','true');
      section.append(header,this._alerts,this._message,this._list,this._live); wrap.append(section); this.shadowRoot.append(style,wrap);
      this._nowLabel = nowLabel; this._section = section;
    }
    connectedCallback() {
      if (this._connected) return; this._connected=true;
      this._setState('loading'); this._draw(); this._load(); this._startTimers();
    }
    disconnectedCallback() {
      this._connected=false; clearInterval(this._refreshTimer); clearInterval(this._countTimer);
      this._refreshTimer=this._countTimer=null; if(this._abort){this._abort.abort();this._abort=null;}
    }
    attributeChangedCallback(name, oldValue, newValue) {
      if(oldValue===newValue || !this.isConnected) return;
      if(name==='src'||name==='now') { this._load(); this._startTimers(); }
      else if(this._data) this._draw();
      else this._draw();
    }
    _settings() {
      const rawLimit=Number(this.getAttribute('limit'));
      const limit=Number.isFinite(rawLimit)&&Number.isInteger(rawLimit)?Math.max(1,Math.min(10,rawLimit)):5;
      const labels=this.getAttribute('labels')==='short'?'short':'full';
      const rawRefresh=Number(this.getAttribute('refresh'));
      const refresh=this.hasAttribute('refresh')&&Number.isFinite(rawRefresh)?Math.max(30,Math.min(600,rawRefresh)):60;
      const nowText=this.getAttribute('now');
      const validNow=nowText && /T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(nowText) && Number.isFinite(Date.parse(nowText));
      return {limit,labels,refresh,frozen:!!validNow,now:validNow?Date.parse(nowText):Date.now()};
    }
    _clockNow(){return this._settings().now;}
    _startTimers(){
      clearInterval(this._refreshTimer);clearInterval(this._countTimer);this._refreshTimer=this._countTimer=null;
      if(!this._connected||this._settings().frozen)return;
      this._countTimer=setInterval(()=>this._draw(),30000);
      this._refreshTimer=setInterval(()=>this._load(),this._settings().refresh*1000);
    }
    async _load(){
      if(!this._connected)return;
      if(this._abort)this._abort.abort();
      const src=this.getAttribute('src'); if(!src){this._data=null;this._setState('error');this._draw();return;}
      const controller=new AbortController();this._abort=controller;
      this._setState('loading');this._draw();
      try{
        const response=await fetch(src,{method:'GET',credentials:'omit',signal:controller.signal});
        if(!response.ok)throw new Error('HTTP '+response.status);
        const feed=await response.json();const data=this._normalise(feed);if(!data)throw new Error('Unsupported feed');
        if(controller!==this._abort||!this._connected)return;
        this._data=data;this._draw();
      }catch(error){if(error.name==='AbortError')return;if(controller!==this._abort||!this._connected)return;this._data=null;this._setState('error');this._draw();}
    }
    _normalise(feed){
      if(!feed||![1,2].includes(feed.schema_version)||!Array.isArray(feed.departures)||!feed.jetty)return null;
      const v2=feed.schema_version===2;const pick=(v,short)=>v&&typeof v==='object'?(v[short?'short':'full']??v.full??''):v;
      const jetty=v2?pick(feed.jetty.name,false):(feed.jetty.name||'');
      const jettyShort=v2?pick(feed.jetty.name,true):(feed.jetty.name_short||jetty);
      const departures=[];
      for(const d of feed.departures){
        if(!d||typeof d!=='object')continue;
        const scheduled=Date.parse(d.scheduled);if(!Number.isFinite(scheduled))continue;
        let expected=scheduled,delay=0;
        if(v2){if(d.status!=='cancelled'&&d.expected){const t=Date.parse(d.expected);if(Number.isFinite(t)){expected=t;delay=Math.max(0,Math.round((t-scheduled)/60000));}}}
        else {delay=d.status==='cancelled'?0:Math.max(0,Number(d.delay_min)||0);expected=scheduled+delay*60000;}
        departures.push({trip:String(d.trip_id??''),route: v2?pick(d.route?.name,false):(d.route_name||''),routeShort:v2?pick(d.route?.name,true):(d.route_name_short||d.route_name||''),place:v2?pick(d.destination,false):(d.to||''),placeShort:v2?pick(d.destination,true):(d.to_short||d.to||''),pier:d.pier==null?'':String(d.pier),scheduled,expected,delay,status:String(d.status||'scheduled')});
      }
      const alerts=Array.isArray(feed.alerts)?feed.alerts.map(a=>({severity:a?.severity==='warning'?'warning':'info',text:v2?pick(a?.text,false):(a?.text||''),short:v2?pick(a?.text,true):(a?.text_short||a?.text||'')})):[];
      const next=feed.first_departure_next_day??feed.next_day_first;
      return {jetty:String(jetty||''),jettyShort:String(jettyShort||jetty||''),generated:Date.parse(feed.generated_at),departures,alerts,next:Number.isFinite(Date.parse(next))?Date.parse(next):null};
    }
    _visibleRows(data,now){
      return data.departures.filter(d=>d.status!=='departed'&&(d.status==='cancelled'||d.expected>=now-60000)).sort((a,b)=>a.expected-b.expected||a.trip.localeCompare(b.trip)).slice(0,this._settings().limit);
    }
    _fmt(ms){return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(ms));}
    _text(key,vars={},labels=this._settings().labels){let s=STRINGS[labels][key]??STRINGS.full[key]??'';return s.replace(/\{(\w+)\}/g,(_,k)=>vars[k]??'');}
    _setState(state){this.setAttribute('state',state);}
    _draw(){
      const cfg=this._settings(),labels=cfg.labels,now=cfg.now,oldState=this.getAttribute('state')||'loading';
      this._title.textContent=this._text('title');this._nowLabel.textContent=this._text('now');this._clock.textContent=this._fmt(now);
      const jetty=this._data?(labels==='short'?this._data.jettyShort:this._data.jetty):'';
      this._jetty.textContent=jetty;this._section.setAttribute('aria-label',this._text('region',{jetty}));
      this._alerts.replaceChildren();this._list.replaceChildren();this._message.hidden=true;
      let state='loading',rows=[];
      if(!this._data){state=oldState==='error'?'error':'loading';}
      else {
        rows=this._visibleRows(this._data,now);
        const stale=Number.isFinite(this._data.generated)&&now-this._data.generated>600000;
        state=rows.length?(stale?'stale':'ready'):'empty';
        for(const a of this._data.alerts){const el=document.createElement('div');el.className='alert'+(a.severity==='warning'?' warning':'');el.setAttribute('part','alert');if(a.severity==='warning'){const w=document.createElement('span');w.className='warning-label';w.textContent=this._text('warning');el.append(w);}el.append(document.createTextNode(labels==='short'?(a.short||a.text):a.text));this._alerts.append(el);}
        if(state==='stale'){this._message.hidden=false;this._message.className='message stale';this._message.textContent=this._text('stale',{time:this._fmt(this._data.generated)});}
        if(state==='empty'){this._message.hidden=false;this._message.className='message empty';this._message.textContent=this._text('empty');if(this._data.next){const p=document.createElement('p');p.textContent=this._text('first_tomorrow',{time:this._fmt(this._data.next)});p.style.margin='6px 0 0';this._message.append(p);}}
        if(state==='ready'||state==='stale')for(const d of rows)this._list.append(this._makeRow(d,now,labels));
      }
      if(state==='error'){this._message.hidden=false;this._message.className='message error';this._message.textContent=this._text('error');}
      if(state==='loading'&&!this._data){this._message.hidden=false;this._message.className='message';this._message.textContent=this._text('loading');}
      this._setState(state);
      const alertKey=this._data?this._data.alerts.map(a=>a.severity+'|'+a.text).join('||'):'';
      if(state!==oldState||alertKey!==this._lastAlertKey)this._live.textContent=state==='ready'||state==='stale'?`${state}. ${this._data.alerts.map(a=>a.text).join('. ')}`:this._message.textContent;
      this._lastAlertKey=alertKey;this._lastState=state;
      this.dispatchEvent(new CustomEvent('nadipaar-departures:render',{bubbles:true,composed:true,detail:{state,rows:rows.length}}));
    }
    _makeRow(d,now,labels){
      const row=document.createElement('li');row.className='row'+(d.status==='cancelled'?' cancelled':'');row.setAttribute('part','row');row.dataset.trip=d.trip;
      const delay=d.status!=='cancelled'&&d.delay>=1;let status=d.status==='cancelled'?'cancelled':d.status==='boarding'?'boarding':delay?'delayed':'on-time';row.dataset.status=status;
      const timecol=document.createElement('div');timecol.className='timecol';const time=document.createElement('time');time.className='time';time.setAttribute('part','time');time.dateTime=new Date(d.expected).toISOString();time.textContent=this._fmt(d.expected);timecol.append(time);
      if(delay){const old=document.createElement('del');old.className='scheduled';old.textContent=this._fmt(d.scheduled);timecol.append(old);}
      const details=document.createElement('div');details.className='details';const dest=document.createElement('div');dest.className='destination';dest.textContent=this._text('to',{place:labels==='short'?(d.placeShort||d.place):d.place});const route=document.createElement('div');route.className='route';route.textContent=labels==='short'?(d.routeShort||d.route):d.route;if(d.pier){const pier=document.createElement('span');pier.className='pier';pier.textContent=this._text('pier',{pier:d.pier});route.append(pier);}details.append(dest,route);
      const statuscol=document.createElement('div');statuscol.className='statuscol';const chip=document.createElement('span');chip.className='status '+status;chip.setAttribute('part','status');chip.textContent=status==='cancelled'?this._text('cancelled'):status==='boarding'?this._text('boarding'):status==='delayed'?this._text('delayed',{n:d.delay}):this._text('on_time');statuscol.append(chip);
      if(status!=='cancelled'){const countdown=document.createElement('div');countdown.className='countdown';const mins=Math.floor((d.expected-now)/60000);countdown.textContent=mins<1?this._text('due'):this._text('in_min',{n:mins});statuscol.append(countdown);}
      row.append(timecol,details,statuscol);return row;
    }
  }
  window.customElements.define('nadipaar-departures',NadipaarDepartures);
})();
