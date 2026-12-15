'use strict';
const $=id=>document.getElementById(id);
const node=(tag,txt='',cls='')=>{const e=document.createElement(tag);if(txt!==''&&txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
const button=(label,fn,cls='')=>{const b=node('button',label,cls);b.type='button';b.addEventListener('click',fn);return b};
const anchor=(label,url)=>{const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{$('storage-status').textContent='Device storage unavailable or full. New changes may not survive a reload.';return false}};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const placeKey=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const goodPoint=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
const safeUrl=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
const CATS={
 All:['All Places','✳','#216d5d','#e0eee4'],Food:['Restaurants','♨','#ac5d3e','#f5e6d9'],Street:['Street Food','◈','#aa6831','#faead4'],Vegetarian:['Vegetarian','♧','#477c41','#e3eedc'],GlutenFree:['Gluten-Free','◇','#557a38','#e8efd7'],Nightlife:['Nightlife','♫','#78558d','#eee4f3'],Dive:['Dive Bars & Pubs','♜','#74586a','#efe2e9'],Clubs:['Nightclubs','♪','#7749a6','#f0e3fa'],Wildlife:['Wildlife','♣','#347e69','#dceee5'],Nature:['Parks & Nature','♣','#34816a','#dceee5'],Culture:['Attractions & Culture','◇','#9c703a','#f4e9d6'],Beach:['Beaches','≈','#377da3','#e0eff5'],Shopping:['Shopping','▣','#986546','#f2e7d9'],Bank:['Banks & ATMs','$','#526d78','#e4ebee'],Rental:['Car Rentals','↔','#526d78','#e4ebee'],Transport:['Transportation','⇄','#526d78','#e4ebee'],Pharmacy:['Pharmacies','+','#8e5755','#f3e5e5'],Hospital:['Hospitals','✚','#a24b4b','#f4e2e1'],Essentials:['Other Essentials','+','#586c78','#e4ebee'],Saved:['★ Saved','★','#a27b39','#f5e9cf'],Visited:['✓ Visited','✓','#517b59','#e3eee3']};
const countryCurrencies={MX:'MXN',CA:'CAD',US:'USD',GB:'GBP',JP:'JPY',AU:'AUD',NZ:'NZD',CH:'CHF',SE:'SEK',NO:'NOK',DK:'DKK',PL:'PLN',CZ:'CZK',HU:'HUF',RO:'RON',TR:'TRY',BR:'BRL',IN:'INR',TH:'THB',CN:'CNY',HK:'HKD',SG:'SGD',MY:'MYR',KR:'KRW',PH:'PHP',ID:'IDR',ZA:'ZAR',IL:'ILS',IS:'ISK',AT:'EUR',BE:'EUR',HR:'EUR',CY:'EUR',EE:'EUR',FI:'EUR',FR:'EUR',DE:'EUR',GR:'EUR',IE:'EUR',IT:'EUR',LV:'EUR',LT:'EUR',LU:'EUR',MT:'EUR',NL:'EUR',PT:'EUR',SK:'EUR',SI:'EUR',ES:'EUR'};
const currencies=['CAD','MXN','USD','EUR','GBP','AUD','BRL','CHF','CNY','CZK','DKK','HKD','HUF','IDR','ILS','INR','ISK','JPY','KRW','MYR','NOK','NZD','PHP','PLN','RON','SEK','SGD','THB','TRY','ZAR'];
const bboxOf=(lat,lon,km=12)=>{const dy=km/111,dx=Math.min(1.5,dy/Math.max(.15,Math.cos(lat*Math.PI/180)));return [Math.max(-180,lon-dx),Math.max(-85,lat-dy),Math.min(180,lon+dx),Math.min(85,lat+dy)]};
const dist=(a,b)=>{const r=Math.PI/180,dLat=(b[0]-a[0])*r,dLon=(b[1]-a[1])*r;const h=Math.sin(dLat/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLon/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)))};
function curatedTags(p){const name=norm(p[1]),desc=norm(p[2]),c=p[0],tags=[c];if(c==='Vegetarian')tags.push('Food');if(c==='Food'&&/taco|taquer|street food|food truck|antojito/.test(name+' '+desc))tags.push('Street');if(c==='Nature'&&/wildlife|turtle|lagoon|biosphere|reserve/.test(name+' '+desc))tags.push('Wildlife');if(c==='Essentials'){if(/bank|atm|banamex/.test(name))tags.push('Bank');if(/rental/.test(name))tags.push('Rental');if(/supermarket/.test(desc))tags.push('Shopping');if(/ado|ferry|terminal/.test(name))tags.push('Transport')}if(c==='Food'&&/mercado/.test(name))tags.push('Shopping');return tags}
const builtin=DESTINATIONS.map(d=>{const bounds=d.bbox.split(',').map(Number),center=[(bounds[1]+bounds[3])/2,(bounds[0]+bounds[2])/2];return {id:d.id,name:d.name,updated:d.updated,region:d.region,tag:d.tag,description:d.intro,color:d.color,bounds,center,country:'Mexico',countryCode:'MX',timezone:'America/Cancun',places:d.places.map(p=>{const co=PLACE_COORDS[p[1]];return {name:p[1],desc:p[2],address:p[4]||'',recommendation:p[5],tags:curatedTags(p),point:goodPoint(co)?co.slice(0,2):null,source:co?.[2]||'',website:safeUrl(p[3]),price:'unknown',hours:'',osm:false}})}});
let localCities=read('tp-cities-v4',[]);if(!Array.isArray(localCities))localCities=[];localCities=localCities.filter(d=>d&&typeof d.id==='string'&&typeof d.name==='string'&&goodPoint(d.center)&&Array.isArray(d.bounds)&&d.bounds.length===4&&d.bounds.every(Number.isFinite)).map(d=>({...d,places:[]}));
let publicCities=[];
function rebuildDestinations(){
 const byId=new Map();
 for(const d of builtin)byId.set(d.id,d);
 for(const d of publicCities)if(!byId.has(d.id))byId.set(d.id,d);
 if(isAdmin())for(const d of localCities)if(!byId.has(d.id))byId.set(d.id,d);
 destinations=[...byId.values()];
}
let destinations=[...builtin],current=destinations[0],categories=new Set(),selected=null,visible=[],map=null,layer=null,referenceLayer=null,markers=new Map(),mapMode='normal',gps=null,tab='explore';
let favourites=read('btm-favourites',[]);if(!Array.isArray(favourites))favourites=[];
let visited=read('tp-visited-v4',[]);if(!Array.isArray(visited))visited=[];
let plans=read('tp-plans-v4',{});if(!plans||typeof plans!=='object'||Array.isArray(plans))plans={};
const idFor=(d,p)=>d.id+'|'+p.name;
const activeCloud=()=>window.tripCloud?.active?.destination?.id===current.id?window.tripCloud.active:null;
const isAdmin=()=>window.tripCloud?.admin===true;
const canEdit=()=>isAdmin()||window.tripCloud?.active?.role==='editor';
const isSaved=p=>activeCloud()?activeCloud().plan.savedPlaces.some(x=>norm(x.name)===norm(p.name)):isAdmin()&&favourites.includes(idFor(current,p));
const catalogueLoads=new Map(), publishedPlaces=new Map(), publishedOverrides=new Map(), publishedHidden=new Map();
let editingPlaceKey=null;
function cataloguePlaces(){
 const hiddenSet=new Set(publishedHidden.get(current.id)||[]);
 const overrides=publishedOverrides.get(current.id)||{};
 const applyOverride=p=>{
  const ov=overrides[placeKey(p.name)];
  if(!ov)return p;
  return {...p,address:typeof ov.address==='string'?ov.address:p.address,point:ov.point===null?null:goodPoint(ov.point)?ov.point.slice(0,2):p.point};
 };
 const originals=current.places.filter(p=>!hiddenSet.has(placeKey(p.name))).map(p=>applyOverride({...p,_builtin:true}));
 const originalKeys=new Set(current.places.map(p=>placeKey(p.name)));
 const imported=(publishedPlaces.get(current.id)||[]).filter(p=>!hiddenSet.has(placeKey(p.name))&&!originalKeys.has(placeKey(p.name))).map(p=>applyOverride({...p,_builtin:false}));
 return [...originals,...imported];
}
const placesForCurrent=()=>{const base=cataloguePlaces();const extra=activeCloud()?.plan.savedPlaces||[];return [...base,...extra.filter(p=>!base.some(x=>norm(x.name)===norm(p.name)))];};
const isVisited=p=>isAdmin()&&visited.includes(idFor(current,p));
const plan=()=>{if(activeCloud())return activeCloud().plan;if(!isAdmin())return {start:'',end:'',hotel:'',notes:'',pin:null,items:[]};const p=plans[current.id]||={start:'',end:'',notes:'',hotel:'',pin:null,items:[]};if(!Array.isArray(p.items))p.items=[];return p};
const savePlan=()=>!canEdit()?false:activeCloud()?window.tripCloud.markDirty():write('tp-plans-v4',plans);
const origin=()=>gps|| (goodPoint(plan().pin)?plan().pin:null);
const mapQuery=p=>p.point?p.point.join(','):p.name+' '+current.name+' '+current.country;
const google=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapQuery(p));
const directions=p=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(mapQuery(p));
function formatDistance(p){const o=origin();if(!o||!goodPoint(p.point))return '';const km=dist(o,p.point);return km<1?Math.round(km*1000)+' m away':km.toFixed(1)+' km away'}
const destinationDateFormat=new Intl.DateTimeFormat('en-CA',{dateStyle:'medium',timeZone:'UTC'});
const importedDateFormat=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/Toronto'});
const catalogueDates=new Map();
function destinationDate(destination){
 const updated=[destination.updated,catalogueDates.get(destination.id)].filter(Boolean).sort().pop();
 return updated?{value:updated,label:destinationDateFormat.format(new Date(updated+'T00:00:00Z'))}:null;
}
function setDestinationDate(element,destination){
 const date=destinationDate(destination);
 if(!date)return;
 element.dateTime=date.value;
 element.textContent=date.label;
}
function destRender(){
 const list=$('dest-list');
 list.replaceChildren();
 for(const destination of destinations){
  const card=button('',()=>switchDest(destination),'dest'+(destination===current?' active':''));
  card.style.setProperty('--tone',destination.color||'#386f91');
  card.setAttribute('aria-pressed',String(destination===current));
  card.append(node('small',destination.region),node('strong',destination.name),
   node('small',destination.tag||'Explore nearby →'));
  if(destinationDate(destination)){
   const updated=node('span','','dest-updated'), time=node('time');
   time.dataset.catalogueDate=destination.id;
   setDestinationDate(time,destination);
   updated.append(node('span','Last Updated'),time);
   card.classList.add('dest-has-date');
   card.append(updated);
  }
  list.append(card);
 }
}

function switchDest(d, sharedView=false){if(d.id!==current.id&&window.tripCloud&&!window.tripCloud.leaveForDestination(d.id))return;$('plan-date').value='';$('plan-time').value='';current=d;editingPlaceKey=null;if(!sharedView&&isAdmin())write('tp-current-v4',d.id);gps=null;categories.clear();selected=null;$('search').value='';$('distance').value='all';$('price').value='all';$('refresh-status').textContent='';$('near').setAttribute('aria-pressed','false');$('near').textContent='◎ Near Me';$('weather-data').replaceChildren(node('p','Select Update forecast for this destination.','muted'));$('weather-status').textContent='';$('rate-status').textContent='';$('rate').value='';$('to-currency').value=countryCurrencies[d.countryCode]||'USD';updateMoney();render(!sharedView);loadCatalogue();renderPlan();renderResources();clock();if(!sharedView&&tab==='explore'&&map)showAll(true)}
function render(fitMap=true){destRender();$('region').textContent=current.region;$('dest-name').textContent=current.name;$('intro').textContent=current.description||'Discover local places, save favourites and plan your day.';renderFilters();renderPlaces(fitMap)}
function renderFilters(){
 const filters=$('filters');
 filters.replaceChildren();
 for(const [tag,theme] of Object.entries(CATS)){
  const chip=button(theme[0],()=>{
   if(tag==='All')categories.clear();
   else if(categories.has(tag))categories.delete(tag);
   else categories.add(tag);
   selected=null;
   syncCategoryFilters();
   renderPlaces(true);
  },'filter'+(['Vegetarian','GlutenFree'].includes(tag)?' veg':''));
  chip.dataset.category=tag;
  filters.append(chip);
 }
 syncCategoryFilters();
}
function syncCategoryFilters(){
 for(const chip of $('filters').querySelectorAll('button')){
  const tag=chip.dataset.category;
  const chosen=tag==='All'?!categories.size:categories.has(tag);
  chip.classList.toggle('active',chosen);
  chip.setAttribute('aria-pressed',String(chosen));
 }
}
function matching(place){
 return !categories.size||[...categories].some(tag=>tag==='Saved'?isSaved(place):
  tag==='Visited'?isVisited(place):place.tags.includes(tag));
}
function renderPlaces(fit=false){updateDiscoveryControls();const q=norm($('search').value),radius=$('distance').value,price=$('price').value,o=origin();visible=(categories.has('Saved')?placesForCurrent():cataloguePlaces()).filter(p=>matching(p)&&(!q||norm(p.name+' '+p.desc+' '+(p.address||'')).includes(q))&&(price==='all'||(p.price||'unknown')===price)&&(radius==='all'||(o&&goodPoint(p.point)&&dist(o,p.point)<=Number(radius))));if(o&&$('sort').value==='distance')visible.sort((a,b)=>(goodPoint(a.point)?dist(o,a.point):Infinity)-(goodPoint(b.point)?dist(o,b.point):Infinity));else if($('sort').value==='name')visible.sort((a,b)=>a.name.localeCompare(b.name));if(selected&&!visible.includes(selected))selected=visible.find(p=>placeKey(p.name)===placeKey(selected.name))||null;selection();$('count').textContent=visible.length+' places · '+cataloguePlaces().length+' in this guide';$('origin-status').textContent=gps?'Distances from current GPS position (straight-line).':goodPoint(plan().pin)?'Distances from your private accommodation pin (straight-line).':'Enter accommodation coordinates in My Plan or use Near Me to calculate distances.';drawCards();if(fit)showAll(true);else{drawPins();if(mapMode==='normal')$('map-status').textContent=mappedCount()+' mapped places · Select a pin or listing.'}}
function shareText(title,text){if(navigator.share){navigator.share({title,text}).catch(e=>{if(e.name!=='AbortError')copyText(text)});}else copyText(text)}
async function copyText(text){try{await navigator.clipboard.writeText(text);$('share-status').textContent='Copied to clipboard.'}catch{window.prompt('Copy this text:',text)}}
function parsePointOrMapUrl(value){
 const raw=String(value||'').trim();
 if(!raw)return null;
 const direct=parseLocation(raw);
 if(direct)return direct;
 const patterns=[
  /!3d([+-]?\d+(?:\.\d+)?)!4d([+-]?\d+(?:\.\d+)?)/,
  /@([+-]?\d+(?:\.\d+)?),([+-]?\d+(?:\.\d+)?)/,
  /[?&](?:q|query|ll|destination)=([+-]?\d+(?:\.\d+)?)(?:,|%2C)([+-]?\d+(?:\.\d+)?)/i
 ];
 for(const pattern of patterns){
  const m=raw.match(pattern);
  if(m){
   const pair=[Number(m[1]),Number(m[2])];
   if(goodPoint(pair))return pair;
  }
 }
 return null;
}
function customDestinationPayload(destination=current){
 if(canImportCatalogue(destination))return undefined;
 return {id:destination.id,name:destination.name,region:destination.region||'',tag:destination.tag||'',description:destination.description||'',country:destination.country||'',countryCode:destination.countryCode||'',timezone:destination.timezone||'',color:destination.color||'#386f91',center:destination.center,bounds:destination.bounds};
}
async function lookupPlaceAddress(query){
 const q=String(query||'').trim();
 if(!q)return null;
 const photonUrl=new URL('https://photon.komoot.io/api/');
 photonUrl.searchParams.set('limit','1');
 photonUrl.searchParams.set('q',q);
 if(goodPoint(current.center)){photonUrl.searchParams.set('lat',current.center[0]);photonUrl.searchParams.set('lon',current.center[1]);}
 try{
  const data=await jsonFetch(photonUrl,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'},10000);
  const match=data.features?.[0],xy=match?.geometry?.coordinates;
  if(Array.isArray(xy)&&goodPoint([xy[1],xy[0]])){
   return {point:[xy[1],xy[0]],label:addressLabel(match?.properties||{})};
  }
 }catch{}
 const nomUrl=new URL('https://nominatim.openstreetmap.org/search');
 nomUrl.searchParams.set('format','jsonv2');
 nomUrl.searchParams.set('limit','1');
 nomUrl.searchParams.set('q',q.toLowerCase().includes(current.name.toLowerCase())?q:q+', '+current.name+(current.country?', '+current.country:''));
 try{
  const list=await jsonFetch(nomUrl,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'},10000);
  const hit=Array.isArray(list)?list[0]:null;
  const lat=Number(hit?.lat),lon=Number(hit?.lon);
  if(goodPoint([lat,lon]))return {point:[lat,lon],label:hit?.display_name||''};
 }catch{}
 return null;
}
async function deleteCataloguePlace(p,triggerBtn){
 if(!isAdmin()||!window.tripCloud?.mapsRequest)return;
 if(!confirm('Delete "'+p.name+'" from Explore for all visitors?'))return;
 const destination=current;
 if(triggerBtn){triggerBtn.disabled=true;triggerBtn.textContent='Deleting…';}
 try{
  await window.tripCloud.mapsRequest({
   action:'deleteCataloguePlace',
   destinationId:destination.id,
   customDestination:customDestinationPayload(destination),
   name:p.name,
   source:p.source||'',
   builtin:p._builtin===true
  });
  if(editingPlaceKey===placeKey(p.name))editingPlaceKey=null;
  if(selected&&placeKey(selected.name)===placeKey(p.name))selected=null;
  await loadCatalogue(true,destination);
  if(current.id===destination.id)catalogueStatus('Deleted "'+p.name+'" from '+destination.name+'.');
 }catch(error){
  if(triggerBtn){triggerBtn.disabled=false;triggerBtn.textContent='Delete';}
  if(current.id===destination.id)catalogueStatus(String(error?.message||'Could not delete place. Try again.').replace(/\s*\[\d{3}\]$/,''));
 }
}
function buildPlaceEditor(p){
 const destination=current;
 const form=node('form','','place-edit');
 const fields=node('div','','fields');
 const addrLabel=node('label','Address','wide');
 const addrInput=node('input');
 addrInput.type='text';
 addrInput.maxLength=220;
 addrInput.placeholder='Street address, neighbourhood, city';
 addrInput.value=p.address||'';
 addrLabel.append(addrInput);

 const coordLabel=node('label','Coordinates (lat, lon) or Google Maps link','wide');
 const coordInput=node('input');
 coordInput.type='text';
 coordInput.placeholder='20.211640, -87.457980 or paste Google Maps URL';
 coordInput.value=goodPoint(p.point)?p.point.map(n=>n.toFixed(6)).join(', '):'';
 coordLabel.append(coordInput);
 fields.append(addrLabel,coordLabel);

 const hint=node('p','Edit the address and click Look Up Address, or paste coordinates / a Google Maps link. Leave coordinates blank to clear the pin.','hint');
 const editStatus=node('p','','status');
 editStatus.setAttribute('role','status');

 const mapsLink=anchor('Check in Google Maps ↗','https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:[p.name,p.address||destination.name,destination.country].filter(Boolean).join(', ')}));
 addrInput.addEventListener('input',()=>{
  mapsLink.href='https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:[p.name,addrInput.value.trim()||destination.name,destination.country].filter(Boolean).join(', ')});
 });
 coordInput.addEventListener('change',()=>{
  const parsed=parsePointOrMapUrl(coordInput.value);
  if(parsed)coordInput.value=parsed.map(n=>n.toFixed(6)).join(', ');
 });

 const lookupBtn=button('Look Up Address',async()=>{
  const query=addrInput.value.trim()||[p.name,destination.name,destination.country].filter(Boolean).join(', ');
  lookupBtn.disabled=true;
  editStatus.textContent='Looking up address…';
  const hit=await lookupPlaceAddress(query);
  lookupBtn.disabled=false;
  if(!hit){
   editStatus.textContent='No match found. Try Check in Google Maps and paste the coordinates or link.';
   return;
  }
  coordInput.value=hit.point.map(n=>n.toFixed(6)).join(', ');
  editStatus.textContent='Matched '+(hit.label||coordInput.value)+'. Review and click Save Location.';
 });
 addrInput.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();lookupBtn.click();}
 });

 const saveBtn=node('button','Save Location','primary');
 saveBtn.type='submit';
 const cancelBtn=button('Cancel',()=>{editingPlaceKey=null;drawCards()});

 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(!isAdmin()||!window.tripCloud?.mapsRequest||saveBtn.disabled)return;
  const address=addrInput.value.trim();
  const coordText=coordInput.value.trim();
  const point=coordText?parsePointOrMapUrl(coordText):null;
  if(coordText&&!point){
   editStatus.textContent='Enter valid latitude, longitude (e.g. 20.2116, -87.4580) or paste a Google Maps link.';
   return;
  }
  saveBtn.disabled=true;lookupBtn.disabled=true;cancelBtn.disabled=true;
  saveBtn.textContent='Saving…';
  editStatus.textContent='Saving location…';
  try{
   await window.tripCloud.mapsRequest({
    action:'updateCataloguePlace',
    destinationId:destination.id,
    customDestination:customDestinationPayload(destination),
    name:p.name,
    source:p.source||'',
    builtin:p._builtin===true,
    address,
    point
   });
   editingPlaceKey=null;
   await loadCatalogue(true,destination);
   if(current.id===destination.id){
    const updated=visible.find(x=>placeKey(x.name)===placeKey(p.name));
    if(updated&&goodPoint(updated.point))selectPlace(updated,false);
    catalogueStatus('Updated location for "'+p.name+'".');
   }
  }catch(error){
   saveBtn.disabled=false;lookupBtn.disabled=false;cancelBtn.disabled=false;
   saveBtn.textContent='Save Location';
   editStatus.textContent=String(error?.message||'Could not save location. Try again.').replace(/\s*\[\d{3}\]$/,'');
  }
 });

 const row=node('div','','row');
 row.append(saveBtn,lookupBtn,cancelBtn,mapsLink);
 form.append(fields,hint,row,editStatus);
 return form;
}
function drawCards(){const root=$('places');root.replaceChildren();if(!visible.length){root.append(node('p','No matching places in this guide. Try a different category or a wider distance filter.','notice'));return}for(const p of visible){const t=CATS[p.tags.find(x=>!['Food','Nature','Nightlife','Essentials'].includes(x))||p.tags[0]]||CATS.Essentials,card=node('article','','place'+(p===selected?' chosen':'')+(isVisited(p)?' visited':'')),icon=node('div',t[1],'symbol');icon.style.setProperty('--tone',t[2]);icon.style.setProperty('--soft',t[3]);icon.setAttribute('aria-hidden','true');const info=node('div');info.append(node('p',p.tags.filter(x=>CATS[x]).map(x=>CATS[x][0]).slice(0,3).join(' · ')+(p.osm?' · Map discovery':''),'category'),node('h3',p.name),node('p',p.desc));if(p.address)info.append(node('p',p.address,'muted'));const meta=node('div','','meta');const dd=formatDistance(p);if(dd)meta.append(node('span',dd));meta.append(node('span',p.hours?'Hours: '+p.hours:'Hours not listed'),node('span',p.price&&p.price!=='unknown'?'Price: '+p.price:'Price not listed'));if(isVisited(p))meta.append(node('span','Visited'));info.append(meta);const actions=node('div','','actions'),s=button(isSaved(p)?'★ Saved':'☆ Save',()=>{const cloud=activeCloud();if(cloud){const list=cloud.plan.savedPlaces;cloud.plan.savedPlaces=isSaved(p)?list.filter(x=>norm(x.name)!==norm(p.name)):[...list,window.tripCloud.cleanPlace(p)];savePlan();}else{const k=idFor(current,p);favourites=isSaved(p)?favourites.filter(x=>x!==k):[...favourites,k];write('btm-favourites',favourites);}renderPlaces(categories.has('Saved'))});s.disabled=!canEdit();s.setAttribute('aria-pressed',String(isSaved(p)));const v=button(isVisited(p)?'✓ Visited':'Mark Visited',()=>{const k=idFor(current,p);visited=isVisited(p)?visited.filter(x=>x!==k):[...visited,k];write('tp-visited-v4',visited);renderPlaces(categories.has('Visited'))});v.disabled=!isAdmin();v.setAttribute('aria-pressed',String(isVisited(p)));const add=button('+ Plan',()=>addToPlan(p));add.disabled=!canEdit();actions.append(button('⌖ Map',()=>selectPlace(p,true)),s,v,add,button('Share',()=>shareText(p.name,p.name+'\n'+p.desc+'\n'+google(p))),anchor('Directions ↗',directions(p)));if(safeUrl(p.website))actions.append(anchor('Website ↗',p.website));if(safeUrl(p.recommendation?.[1]))actions.append(anchor('Recommended by '+p.recommendation[0]+' ↗',p.recommendation[1]));const key=placeKey(p.name);const canManage=isAdmin()&&typeof p._builtin==='boolean';if(canManage){const editBtn=button(editingPlaceKey===key?'Close Edit':'Edit Location',()=>{editingPlaceKey=editingPlaceKey===key?null:key;drawCards()});editBtn.setAttribute('aria-expanded',String(editingPlaceKey===key));const delBtn=button('Delete',()=>deleteCataloguePlace(p,delBtn),'danger');actions.append(editBtn,delBtn);}info.append(actions);if(canManage&&editingPlaceKey===key)info.append(buildPlaceEditor(p));card.append(icon,info);root.append(card)}}
function initMap(){if(!window.L){$('map-status').textContent='Map library unavailable. Lists and saved planning data still work.';return}map=L.map('map',{scrollWheelZoom:false});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);layer=L.layerGroup().addTo(map);referenceLayer=L.layerGroup().addTo(map);map.on('zoomend',()=>{if(!window.tripGoogleMap?.active())drawPins()})}
function leafletView(){if(window.tripGoogleMap?.active())return;$('map').hidden=false;mapMode='normal';if(map)map.invalidateSize()}
function pinIcon(symbol,color,cls=''){const e=node('div',symbol,'pin '+cls);e.style.setProperty('--tone',color);return L.divIcon({html:e,className:'custom-pin',iconSize:[30,30],iconAnchor:[15,15],popupAnchor:[0,-15]})}
function drawPins(){
 if(window.tripGoogleMap?.active()){
  window.tripGoogleMap.draw(window.tripPlannerBridge.visibleCatalogue());
  return;
 }
 if(!map)return;
 layer.clearLayers();markers.clear();
 const zoom=map.getZoom();
 if(!Number.isFinite(zoom))return;
 const cells=new Map();
 for(const place of visible){
  if(!goodPoint(place.point))continue;
  const px=map.project(place.point,zoom);
  const key=place===selected||zoom>=19?place:Math.floor(px.x/55)+':'+Math.floor(px.y/55);
  const group=cells.get(key)||[];
  group.push(place);
  cells.set(key,group);
 }
 for(const group of cells.values()){
  if(group.length>1){
   const bounds=L.latLngBounds(group.map(place=>place.point));
   const label=group.length+' places. Zoom in to see them.';
   const cluster=L.marker(bounds.getCenter(),{
    title:label,alt:label,icon:pinIcon(String(group.length),'#176c69')
   }).addTo(layer);
   cluster.on('click',()=>map.fitBounds(bounds.pad(.15),{maxZoom:Math.min(19,zoom+3),padding:[30,30]}));
   continue;
  }
  const place=group[0],theme=CATS[place.tags[0]]||CATS.Essentials;
  const marker=L.marker(place.point,{title:place.name,alt:place.name,
   icon:pinIcon(theme[1],theme[2],place===selected?'highlight':'')}).addTo(layer);
  const popup=node('div');
  popup.append(node('h3',place.name),node('p',place.desc));
  if(place.address)popup.append(node('p',place.address));
  popup.append(anchor('Directions ↗',directions(place)));
  marker.bindPopup(popup,{maxWidth:220,autoPanPaddingTopLeft:[46,12],autoPanPaddingBottomRight:[12,12]});
  marker.on('click',()=>{selected=place;drawCards();selection()});
  markers.set(place,marker);
 }
 drawReference();legend();
}
const mappedCount=()=>visible.filter(place=>goodPoint(place.point)).length;
function drawReference(){if(!map)return;referenceLayer.clearLayers();if(goodPoint(plan().pin))L.marker(plan().pin,{icon:pinIcon('H','#163e3b','ref'),title:'Private accommodation pin'}).addTo(referenceLayer).bindPopup(node('p','Your accommodation reference'));if(goodPoint(gps))L.circleMarker(gps,{radius:9,color:'#fff',weight:3,fillColor:'#2678c9',fillOpacity:1}).addTo(referenceLayer).bindPopup('Your GPS position')}
function legend(){const root=$('legend');root.replaceChildren();for(const c of new Set(visible.filter(p=>goodPoint(p.point)).map(p=>p.tags[0]))){const span=node('span'),i=node('i');i.style.setProperty('--tone',(CATS[c]||CATS.Essentials)[2]);span.append(i,document.createTextNode((CATS[c]||CATS.Essentials)[0]));root.append(span)}}
function selection(){const e=$('selection');e.hidden=!selected;if(!selected)return;e.replaceChildren(node('h3',selected.name),node('p',selected.desc),anchor('Open Google Maps ↗',google(selected)))}
function showAll(fit=false){selected=null;selection();leafletView();drawCards();drawPins();if(window.tripGoogleMap?.active()&&fit){window.tripGoogleMap.fit();}else if(map&&fit){const points=visible.filter(p=>goodPoint(p.point)).map(p=>p.point);const o=origin();if(o)points.push(o);if(points.length)map.fitBounds(L.latLngBounds(points).pad(.15),{maxZoom:14,padding:[15,15]});else map.setView(current.center,12)}$('map-status').textContent=map?mappedCount()+' mapped places · Select a pin or a listing. Unmapped places use a Google Maps search.':'Map unavailable; use Directions on the listings.'}
function setMapCollapsed(collapsed){const body=$('map-body'),btn=$('toggle-map');if(!body||!btn)return;body.hidden=collapsed;$('reset-map').hidden=collapsed;btn.setAttribute('aria-expanded',String(!collapsed));btn.textContent=collapsed?'Show Map':'Hide Map';if(!collapsed&&map&&!window.tripGoogleMap?.active())map.invalidateSize()}
function selectPlace(p,scroll=false){if(scroll)setMapCollapsed(false);selected=p;drawCards();selection();if(window.tripGoogleMap?.active()&&goodPoint(p.point)){window.tripGoogleMap.locate(p);}
else if(map&&goodPoint(p.point)){leafletView();map.setView(p.point,Math.max(map.getZoom(),15),{animate:false});drawPins();markers.get(p)?.openPopup();$('map-status').textContent='Selected: '+p.name+' · Verify the actual entrance.'}else{mapMode='search';$('map-status').textContent='This place has no mapped pin. Use Directions to find it.'}if(scroll&&matchMedia('(max-width:780px)').matches)$('map-panel').scrollIntoView({behavior:'smooth'})}
let locationKey='',lookupVersion=0;
function parseLocation(value){
 const parts=value.trim().split(/\s*,\s*/);
 if(parts.length!==2||!parts.every(x=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(x)))return null;
 const pair=parts.map(Number);
 return goodPoint(pair)?pair:null;
}
function locationContext(){
 const trip=activeCloud(),p=plan();
 return JSON.stringify([current.id,trip?.id||'',canEdit(),p.hotel||'',p.pin||null]);
}
function displayLocation(){
 const key=locationContext();
 if(key===locationKey)return;
 locationKey=key;lookupVersion++;
 const p=plan();
 $('hotel').value=p.hotel||'';
 $('pin-coords').value=goodPoint(p.pin)?p.pin.map(n=>n.toFixed(6)).join(', '):'';
 $('location-status').textContent='';
}
function addressLabel(properties){
 const street=[properties.housenumber,properties.street].filter(Boolean).join(' ');
 const parts=[properties.name,street,properties.city||properties.district,properties.state,properties.postcode,properties.country];
 return [...new Set(parts.filter(Boolean))].join(', ');
}
async function lookupLocation(field){
 if(!canEdit())return;
 const version=++lookupVersion,key=locationContext(),reverse=field.id==='pin-coords';
 const input=field.value.trim(),point=reverse?parseLocation(input):null;
 const message=$('location-status');
 if(!input||(reverse&&!point)){message.textContent=reverse?'Enter latitude and longitude separated by a comma.':'Enter an address or hotel name first.';return}
 const url=new URL(reverse?'https://photon.komoot.io/reverse':'https://photon.komoot.io/api/');
 url.searchParams.set('limit','1');
 if(reverse){url.searchParams.set('lat',point[0]);url.searchParams.set('lon',point[1])}
 else{
   url.searchParams.set('q',input);
   if(goodPoint(current.center)){url.searchParams.set('lat',current.center[0]);url.searchParams.set('lon',current.center[1])}
 }
 message.textContent='Looking up location…';
 try{
   const data=await jsonFetch(url,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'},12000);
   if(version!==lookupVersion||key!==locationContext()||!canEdit())return;
   const match=data.features?.[0],xy=match?.geometry?.coordinates;
   const label=addressLabel(match?.properties||{});
   if(!Array.isArray(xy)||!goodPoint([xy[1],xy[0]])||(reverse&&!label)){
     message.textContent=reverse?'No nearby address found. You can still save these coordinates.':'No match found. Add the city or enter coordinates manually.';return
   }
   if(reverse)$('hotel').value=label;
   else $('pin-coords').value=[xy[1],xy[0]].map(n=>n.toFixed(6)).join(', ');
   message.textContent=(reverse?'Nearest mapped address':('Matched '+(label||'location')))+'. Review before saving.';
 }catch{if(version===lookupVersion&&key===locationContext())message.textContent='Location lookup is unavailable. Try again or enter coordinates manually.'}
}
function setupLocation(){
 for(const id of ['hotel','pin-coords']){
   const field=$(id);
   field.oninput=()=>{lookupVersion++;$(id==='hotel'?'pin-coords':'hotel').value='';$('location-status').textContent=''};
   field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();lookupLocation(field)}};
 }
 $('save-pin').onclick=()=>{
   if(!canEdit())return;
   const point=parseLocation($('pin-coords').value);
   if(!point){$('location-status').textContent='Look up an address or enter valid coordinates first.';return}
   lookupVersion++;const p=plan();p.hotel=$('hotel').value.trim();p.pin=point;savePlan();
   locationKey='';displayLocation();renderPlaces(false);
   $('location-status').textContent=activeCloud()?'Location set. Choose Save & Sync to update the shared trip.':'Accommodation location saved.';
 };
}
function nearMe(){if(!navigator.geolocation){$('refresh-status').textContent='GPS is not available on this browser.';return}if(gps){gps=null;$('near').textContent='◎ Near Me';$('near').setAttribute('aria-pressed','false');$('distance').value='all';renderPlaces(true);return}$('near').disabled=true;$('refresh-status').textContent='Requesting your location…';navigator.geolocation.getCurrentPosition(pos=>{gps=[pos.coords.latitude,pos.coords.longitude];$('near').disabled=false;$('near').textContent='◎ GPS On';$('near').setAttribute('aria-pressed','true');$('distance').value='5';$('sort').value='distance';leafletView();renderPlaces(false);if(map)map.setView(gps,13);$('refresh-status').textContent='GPS enabled locally. Refresh to discover places in this area; create/select the correct destination first.';},()=>{$('near').disabled=false;$('refresh-status').textContent='Location permission unavailable. Use a private accommodation pin instead.'},{enableHighAccuracy:false,timeout:15000,maximumAge:60000})}
async function jsonFetch(url,options={},timeout=30000){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const r=await fetch(url,{...options,signal:controller.signal});if(!r.ok)throw Error('Service returned '+r.status);return await r.json()}finally{clearTimeout(timer)}}
function canImportCatalogue(destination=current){
 return builtin.some(d=>d.id===destination.id);
}
function canLoadCatalogue(destination=current){
 return /^[a-z0-9-]{2,80}$/.test(String(destination?.id||''));
}
function updateDiscoveryControls(){
 window.tripGoogleMap?.updateAccess();
 $('catalogue-import').hidden=!isAdmin()||!canImportCatalogue();
 if($('catalogue-url-form'))$('catalogue-url-form').hidden=!isAdmin();
 $('catalogue-status').hidden=!isAdmin()||!$('catalogue-status').textContent;
 const review=$('catalogue-review');
 review.hidden=!isAdmin()||review.dataset.destination!==current.id||!review.childElementCount;
}
function loadCatalogue(force=false,destination=current){
 const cloud=window.tripCloud;
 if(!cloud?.readCatalogue||!canLoadCatalogue(destination))return;
 if(!force&&catalogueLoads.has(destination.id))return catalogueLoads.get(destination.id);
 const task=cloud.readCatalogue(destination.id).then(({places,overrides,hidden,updatedAt})=>{
  publishedPlaces.set(destination.id,places);
  publishedOverrides.set(destination.id,overrides||{});
  publishedHidden.set(destination.id,hidden||[]);
  if(updatedAt!==null){
   const parts=importedDateFormat.formatToParts(new Date(updatedAt));
   const part=key=>parts.find(item=>item.type===key).value;
   catalogueDates.set(destination.id,part('year')+'-'+part('month')+'-'+part('day'));
  }else if(destination.id==='tulum'&&places.length){
   catalogueDates.set(destination.id,'2026-12-06');
  }
  for(const time of $('dest-list').querySelectorAll('time[data-catalogue-date]')){
   if(time.dataset.catalogueDate===destination.id)setDestinationDate(time,destination);
  }
  if(current.id===destination.id)renderPlaces(false);
 }).catch(error=>{
  if(catalogueLoads.get(destination.id)===task)catalogueLoads.delete(destination.id);
  if(force)throw error;
 });
 catalogueLoads.set(destination.id,task);
 return task;
}
function loadCatalogueDates(){
 for(const destination of destinations)loadCatalogue(false,destination);
}
async function loadPublicDestinations(){
 const cloud=window.tripCloud;
 if(!cloud?.readDestinations)return;
 try{
  const list=await cloud.readDestinations();
  publicCities=(Array.isArray(list)?list:[]).filter(d=>d&&typeof d.id==='string'&&typeof d.name==='string'&&goodPoint(d.center)&&Array.isArray(d.bounds)&&d.bounds.length===4&&d.bounds.every(Number.isFinite)).map(d=>({...d,places:[]}));
  rebuildDestinations();
  destRender();
  for(const d of publicCities)loadCatalogue(false,d);
 }catch{}
}

function catalogueStatus(text){
 $('catalogue-status').textContent=text;
 $('catalogue-status').hidden=!text||!isAdmin();
}
function showCatalogueReview(destination, report){
 const review=$('catalogue-review');
 review.replaceChildren();
 review.dataset.destination=destination.id;
 review.hidden=!report.candidates.length;
 if(review.hidden)return;
 review.append(node('p','Check that the location matches and is still operating. Select only the places you can confirm.','muted'));
 const list=node('ul');
 const checks=[];
 const publish=button('Publish Checked Places',async()=>{
  if(!isAdmin()||current.id!==destination.id)return;
  const checked=checks.flatMap((input,index)=>input.checked?[index]:[]);
  if(!checked.length)return;
  publish.disabled=true;
  try{
   const result=await window.tripCloud.mapsRequest({action:'publishCatalogue',destinationId:destination.id,startedAt:report.startedAt,checked});
   if(review.dataset.destination===destination.id){
    review.replaceChildren();
    review.hidden=true;
   }
   const counts=Object.entries(result.categories).map(([tag,count])=>count+' '+(CATS[tag]?.[0]||tag));
   const summary=destination.name+' · '+result.imported+' imported'+(counts.length?' ('+counts.join(', ')+')':'')+'.';
   if(current.id===destination.id)catalogueStatus(summary);
   if(result.imported){
    try{await loadCatalogue(true,destination)}catch{if(current.id===destination.id)catalogueStatus(summary+' Reload the page to see the new places.')}
   }
  }catch(error){
   if(current.id===destination.id)catalogueStatus(error.code==='functions/failed-precondition'?
    'This review has expired. Run Scrape to Database again.':'The checked places could not be published. Try again.');
   publish.disabled=false;
  }
 },'primary');
 publish.disabled=true;
 for(const place of report.candidates){
  const row=node('li');
  const title=node('strong',place.name);
  row.append(title,node('div',[place.address,place.tags.map(tag=>CATS[tag]?.[0]||tag).join(', ')].filter(Boolean).join(' · '),'muted'));
  const map=anchor('Check in Google Maps ↗','https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:[place.name,destination.name,destination.country].filter(Boolean).join(', ')}));
  const links=node('div','','row');
  links.append(map,anchor('Compare OpenStreetMap Pin ↗',place.source));
  if(place.recommendation)links.append(anchor('Recommended by '+place.recommendation[0]+' ↗',place.recommendation[1]));
  const confirm=node('label');
  const checkbox=node('input');
  checkbox.type='checkbox';
  checkbox.disabled=true;
  map.addEventListener('click',()=>{checkbox.disabled=false});
  checkbox.addEventListener('change',()=>{publish.disabled=!checks.some(input=>input.checked)});
  checks.push(checkbox);
  confirm.append(checkbox,document.createTextNode(' Location and opening status confirmed'));
  row.append(links,confirm);
  list.append(row);
 }
 review.append(list,publish);
}
async function importCatalogue(){
 if(!isAdmin()||!canImportCatalogue()||$('catalogue-import').disabled)return;
 const destination=current, button=$('catalogue-import');
 const scope=[...categories].filter(tag=>tag!=='Saved'&&tag!=='Visited');
 if(categories.size&&!scope.length){
  catalogueStatus('Choose a place category or All Places to import. Saved and Visited only filter your guide.');
  return;
 }
 const scopeLabel=scope.length?scope.map(tag=>CATS[tag][0]).join(', '):'all categories';
 button.disabled=true;
 button.textContent='Checking Sources…';
 catalogueStatus('Checking '+scopeLabel+' in '+destination.name+'…');
 try{
  const report=await window.tripCloud.mapsRequest({action:'importCatalogue',destinationId:destination.id,categories:scope});
  if(current.id!==destination.id||!isAdmin())return;
  const candidateCount=report.candidates.length;
  const outcome=candidateCount?candidateCount+' ready for your Google Maps check':'No clear new matches in this batch';
  const summary=destination.name+' · '+scopeLabel+' · '+outcome+
   ' · '+report.duplicates+' duplicates · '+report.skipped+' unverified matches skipped.'+
   (report.unscanned?' More leads are available for a later scan.':'')+
   (report.lookupFailures||report.sourceFailures?' Some sources did not respond.':'');
  catalogueStatus(summary);
  showCatalogueReview(destination,report);
 }catch(error){
  catalogueStatus(error.code==='functions/resource-exhausted'||error.code==='functions/unavailable'?
   error.message.replace(/\s*\[\d{3}\]$/,''):'The import could not finish. Try again later.');
 }finally{
  button.textContent='Scrape to Database';
  button.disabled=false;
 }
}
async function importFromUrl(event){
 event.preventDefault();
 const form=$('catalogue-url-form'),input=$('catalogue-url'),button=$('catalogue-url-import');
 if(!isAdmin()||!form||!input.reportValidity()||button.disabled)return;
 const destination=current,url=input.value.trim();
 button.disabled=true;
 button.textContent='Scanning…';
 catalogueStatus('Scanning '+url+' for '+destination.name+'…');
 try{
  const payload={action:'importUrl',destinationId:destination.id,url,categories:[]};
  if(!canImportCatalogue(destination))payload.customDestination={id:destination.id,name:destination.name,region:destination.region||'',tag:destination.tag||'',description:destination.description||'',country:destination.country||'',countryCode:destination.countryCode||'',timezone:destination.timezone||'',color:destination.color||'#386f91',center:destination.center,bounds:destination.bounds};
  const result=await window.tripCloud.mapsRequest(payload);
  if(current.id!==destination.id||!isAdmin())return;
  const note=result.placesConfigured?'':' (OSM matched; add Google Places server key for open/closed check)';
  const quotaNote=result.quotaHit?' · Monthly Google Places free limit reached':'';
  catalogueStatus(destination.name+' · '+result.imported+' auto-saved ('+result.candidates+' found · '+result.duplicates+' duplicates · '+result.closedSkipped+' closed · '+result.skipped+' unmatched)'+quotaNote+note+'.');
  if(result.imported){
   input.value='';
   await loadCatalogue(true,destination);
  }
 }catch(error){
  const msg=String(error?.message||'').replace(/\s*\[\d{3}\]$/,'');
  catalogueStatus(!msg||msg==='internal'?'Could not scan that website URL. Try again or pick another article link.':msg);
 }finally{
  button.textContent='Scan & Save';
  button.disabled=false;
 }
}
async function citySearch(e){e.preventDefault();if(!isAdmin())return;const q=$('city-query').value.trim(),r=$('city-results');if(q.length<2)return;r.replaceChildren(node('p','Searching cities…','muted'));try{const data=await jsonFetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=8&language=en&format=json',{},15000);r.replaceChildren();if(!data.results?.length){r.append(node('p','No matches. Try a city name rather than a full street address.','muted'));return}for(const x of data.results){if(!goodPoint([x.latitude,x.longitude]))continue;const label=[x.name,x.admin1,x.country].filter(Boolean).join(', ');r.append(button(label,()=>{let d=destinations.find(a=>a.id==='city-'+x.id||norm(a.name)===norm(x.name)&&a.countryCode===x.country_code);if(!d){d={id:'city-'+x.id,name:x.name,region:[x.admin1,x.country].filter(Boolean).join(' · '),tag:'Custom destination',description:'Explore '+x.name+' using map discovery, local guides and travel tools.',country:x.country||'',countryCode:x.country_code||'',timezone:x.timezone||'',color:'#386f91',center:[x.latitude,x.longitude],bounds:bboxOf(x.latitude,x.longitude,12),places:[]};destinations.push(d);if(!isAdmin())return;localCities.push(d);write('tp-cities-v4',localCities.map(({places,...rest})=>rest));const{places,...card}=d;window.tripCloud?.mapsRequest?.({action:'publishDestination',destination:card}).catch(()=>{})}switchDest(d);$('add-panel').hidden=true;r.replaceChildren();setTab('explore');if(map)map.setView(d.center,13)},'result-btn'))}}catch{r.replaceChildren(node('p','City search unavailable. Try again when connected.','notice'))}}
function renderPlan(){const p=plan();$('trip-start').value=p.start||'';$('trip-end').value=p.end||'';displayLocation();$('notes').value=p.notes||'';$('plan-date').value=$('plan-date').value||p.start||'';const choices=$('plan-place');choices.replaceChildren(node('option','Select a saved place'));choices.firstChild.value='';for(const x of placesForCurrent().filter(isSaved)){const o=node('option',x.name);o.value=x.name;choices.append(o)}drawPlanItems()}
let itineraryView='list', calendarContext='', calendarMonth='', calendarDay='';
const calendarMonthFormat=new Intl.DateTimeFormat('en-CA',{month:'long',year:'numeric',timeZone:'UTC'});
const calendarDayFormat=new Intl.DateTimeFormat('en-CA',{dateStyle:'full',timeZone:'UTC'});
function sortedActivities(items){
 return [...items].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||
  (a.time||'99').localeCompare(b.time||'99'));
}
function dateKey(date){
 const text=String(date||'');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(text))return '';
 const parsed=new Date(text+'T00:00:00Z');
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===text?text:'';
}
function calendarDate(key){return new Date(key+'T00:00:00Z')}
function destinationToday(){
 try{
  const parts=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',
   timeZone:current.timezone||undefined}).formatToParts(new Date());
  const part=key=>parts.find(p=>p.type===key).value;
  return part('year')+'-'+part('month')+'-'+part('day');
 }catch{return new Date().toISOString().slice(0,10)}
}
function itineraryMode(mode){
 itineraryView=mode;
 $('itinerary-list').setAttribute('aria-pressed',String(mode==='list'));
 $('itinerary-calendar').setAttribute('aria-pressed',String(mode==='calendar'));
 drawPlanItems();
}
function shiftCalendarMonth(step){
 const month=calendarDate(calendarMonth+'-01');
 month.setUTCMonth(month.getUTCMonth()+step);
 const next=dateKey(month.toISOString().slice(0,10));
 if(!next||next.startsWith('0000'))return;
 calendarMonth=next.slice(0,7);
 calendarDay='';
 drawPlanItems();
}
function calendarItems(items){
 const panel=$('itinerary-calendar-view');
 panel.hidden=itineraryView!=='calendar';
 const key=current.id+':'+(activeCloud()?.id||'');
 if(calendarContext!==key){
  calendarContext=key;
  calendarMonth=calendarDay='';
 }
 if(panel.hidden)return items;
 if(!calendarMonth){
  calendarDay=items.map(item=>dateKey(item.date)).find(Boolean)||dateKey(plan().start)||destinationToday();
  calendarMonth=calendarDay.slice(0,7);
 }
 const first=calendarDate(calendarMonth+'-01'),last=new Date(first);
 last.setUTCMonth(last.getUTCMonth()+1,0);
 $('itinerary-month').textContent=calendarMonthFormat.format(first);
 const grid=$('itinerary-days');
 const counts=new Map();
 for(const item of items)if(item.date)counts.set(item.date,(counts.get(item.date)||0)+1);
 grid.replaceChildren();
 for(const day of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])grid.append(node('span',day,'calendar-weekday'));
 for(let pad=0;pad<first.getUTCDay();pad++)grid.append(node('span'));
 for(let day=1;day<=last.getUTCDate();day++){
  const date=calendarMonth+'-'+String(day).padStart(2,'0');
  const count=counts.get(date)||0;
  const cell=button(String(day),()=>{
   calendarDay=date;
   if(canEdit())$('plan-date').value=date;
   drawPlanItems();
   $('itinerary-days').querySelector('[aria-pressed="true"]')?.focus();
  },'calendar-day');
  cell.setAttribute('aria-pressed',String(date===calendarDay));
  cell.setAttribute('aria-label',calendarDayFormat.format(calendarDate(date))+
    (count?', '+count+(count===1?' activity':' activities'):''));
  if(count)cell.append(node('span',String(count),'calendar-count'));
  grid.append(cell);
 }
 $('itinerary-selected-day').textContent=calendarDay?calendarDayFormat.format(calendarDate(calendarDay)):'Choose a date to see its activities.';
 return calendarDay?items.filter(item=>item.date===calendarDay):[];
}
function drawPlanItems(){const root=$('plan-items'),items=calendarItems(sortedActivities(plan().items));root.replaceChildren();if(!items.length){if(itineraryView==='list'||calendarDay)root.append(node('p',itineraryView==='calendar'?'No activities scheduled for this day.':'No activities yet. Use + Plan on a listing or add a saved place.','muted'));return}for(const item of items){const el=node('article','','plan-item'),row=node('div','','row between'),heading=node('strong',item.name);row.append(heading,button('Remove',()=>{plan().items=plan().items.filter(i=>i.id!==item.id);savePlan();drawPlanItems()}));const date=node('input');date.type='date';date.value=item.date||'';date.setAttribute('aria-label','Activity date');date.onchange=()=>{item.date=date.value;savePlan();drawPlanItems()};const time=node('input');time.type='time';time.value=item.time||'';time.setAttribute('aria-label','Activity time');time.onchange=()=>{item.time=time.value;savePlan();drawPlanItems()};const controls=node('div','','row');controls.append(date,time);el.append(row,controls);if(item.desc)el.append(node('p',item.desc));if(item.url&&safeUrl(item.url))el.append(anchor('Directions ↗',item.url));root.append(el)}}
function addToPlan(p){if(!canEdit())return;const pp=plan();pp.items.push({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),name:p.name,desc:p.desc,date:$('plan-date').value||pp.start||'',time:$('plan-time').value||'',url:directions(p)});savePlan();renderPlan();setTab('plan');$('plan-status').textContent=p.name+' added. Adjust its date and time below.'}
function itineraryText(){const p=plan(),include=$('share-private').checked;let lines=[current.name+' · Trip Planner'];if(include){if(p.start||p.end)lines.push((p.start||'')+' – '+(p.end||''));if(p.hotel)lines.push('Accommodation: '+p.hotel);if(p.notes)lines.push(p.notes)}for(const i of sortedActivities(p.items)){lines.push((include?[i.date,i.time].filter(Boolean).join(' ')+' ':'')+i.name+(i.url?'\n'+i.url:''))}return lines.join('\n\n')}
function itineraryDownloadText(){
 const lines=[current.name+' · Trip Itinerary'];
 const items=sortedActivities(plan().items);
 if(!items.length)return lines.concat('No activities scheduled.').join('\n\n');
 lines.push('Times are local to the destination'+(current.timezone?' ('+current.timezone+')':'')+'.');
 for(const item of items){
  const date=dateKey(item.date)||'Date not set';
  const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.time||'')?item.time:'Time not set';
  const url=safeUrl(item.url);
  lines.push(date+' | '+time+' | '+item.name+(url?'\n'+url:''));
 }
 return lines.join('\n\n');
}
function setTab(t){if(t!=='tools')stopPhrase();tab=t;for(const name of ['explore','plan','tools']){$(name+'-view').hidden=name!==t;const b=$('tab-'+name);b.classList.toggle('active',name===t);b.setAttribute('aria-selected',String(name===t))}if(t==='explore'){if(map){map.invalidateSize();drawPins()}}if(t==='plan')renderPlan();if(t==='tools'){renderResources();clock()}}
function clock(){const f=(tz)=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:tz,hour:'2-digit',minute:'2-digit',hour12:false,timeZoneName:'short'}).format(new Date())}catch{return 'Unknown'}};$('clock').textContent=current.name+': '+(current.timezone?f(current.timezone):'time zone unavailable')+' · Toronto: '+f('America/Toronto')}
function weatherLabel(code){if(code===0)return 'Clear';if(code<=3)return 'Partly cloudy';if(code<=48)return 'Fog';if(code<=57)return 'Drizzle';if(code<=67)return 'Rain';if(code<=77)return 'Snow';if(code<=82)return 'Showers';if(code<=86)return 'Snow showers';return 'Thunderstorms'}
async function weather(){const d=current;$('weather-status').textContent='Loading forecast…';$('weather-refresh').disabled=true;try{const [lat,lon]=d.center;const f=await jsonFetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7',{},20000);if(!f.current||!f.daily)throw Error('Unavailable');if(d!==current)return;d.timezone=f.timezone||d.timezone;clock();const root=$('weather-data');root.replaceChildren(node('div',Math.round(f.current.temperature_2m)+'°C · '+weatherLabel(f.current.weather_code),'big'),node('p','Wind '+Math.round(f.current.wind_speed_10m)+' km/h · '+d.name,'muted'));const days=node('div','','days');f.daily.time.forEach((day,i)=>{const c=node('div','','day');c.append(node('div',new Date(day+'T12:00:00').toLocaleDateString('en-CA',{weekday:'short'})),node('strong',Math.round(f.daily.temperature_2m_max[i])+'°'),node('div',Math.round(f.daily.temperature_2m_min[i])+'°'),node('div',weatherLabel(f.daily.weather_code[i])),node('div',f.daily.precipitation_probability_max[i]==null?'Rain —':f.daily.precipitation_probability_max[i]+'% rain'));days.append(c)});root.append(days);$('weather-status').textContent='Forecast: Open-Meteo. Not an official weather warning service.'}catch{$('weather-status').textContent='Forecast unavailable. Internet access is required.'}finally{$('weather-refresh').disabled=false}}
function updateMoney(){const a=Number($('amount').value),r=Number($('rate').value),to=$('to-currency').value;$('money-answer').textContent=$('amount').value!==''&&a>=0&&r>0&&Number.isFinite(a*r)?new Intl.NumberFormat('en-CA',{style:'currency',currency:to,currencyDisplay:'code'}).format(a*r):'Enter a rate or fetch latest.'}
async function fetchRate(){const from=$('from-currency').value,to=$('to-currency').value;$('rate-status').textContent='Loading exchange rate…';$('rate-refresh').disabled=true;try{if(from===to){$('rate').value=1;$('rate-status').textContent='Same currency.';updateMoney();return}const d=await jsonFetch('https://api.frankfurter.dev/v1/latest?base='+from+'&symbols='+to,{},15000);if(!(d.rates?.[to]>0))throw Error('No rate');if(from!==$('from-currency').value||to!==$('to-currency').value)return;$('rate').value=d.rates[to];$('rate-status').textContent='Reference rate dated '+d.date+' · Frankfurter. Not a live bank/ATM quote.';updateMoney()}catch{$('rate-status').textContent='Rate unavailable. Enter a manual rate from your bank.'}finally{$('rate-refresh').disabled=false}}
function tip(){const b=Number($('bill').value),t=Number($('tip-percent').value),n=Math.max(1,Math.floor(Number($('split').value)||1));if(!Number.isFinite(b*t)||b<0||t<0){$('tip-answer').textContent='Enter valid amounts.';return}$('tip-answer').textContent='Tip '+(b*t/100).toFixed(2)+' · Total '+(b*(1+t/100)).toFixed(2)+' · Each '+(b*(1+t/100)/n).toFixed(2)}
const phraseGroups={
  "Everyday":[
    ["Hello.","Hola.","Bonjour."],
    ["Please.","Por favor.","S’il vous plaît."],
    ["Thank you.","Gracias.","Merci."],
    ["Excuse me.","Disculpe.","Excusez-moi."],
    ["Do you speak English?","¿Habla inglés?","Parlez-vous anglais ?"],
    ["Could you speak more slowly, please?","¿Podría hablar más despacio, por favor?","Pourriez-vous parler plus lentement, s’il vous plaît ?"],
    ["I don’t understand.","No entiendo.","Je ne comprends pas."],
    ["Where are the restrooms?","¿Dónde están los baños?","Où sont les toilettes ?"]
  ],
  "Food & Dietary Needs":[
    ["A table for one, please.","Una mesa para una persona, por favor.","Une table pour une personne, s’il vous plaît."],
    ["May I see the menu, please?","¿Me trae el menú, por favor?","Puis-je voir le menu, s’il vous plaît ?"],
    ["Do you have vegetarian dishes?","¿Tiene platos vegetarianos?","Avez-vous des plats végétariens ?"],
    ["I have celiac disease. I can’t eat wheat, barley, or rye.","Tengo enfermedad celíaca. No puedo comer trigo, cebada ni centeno.","J’ai la maladie cœliaque. Je ne peux pas manger de blé, d’orge ni de seigle."],
    ["Can you prepare my meal separately with clean utensils?","¿Puede preparar mi comida por separado con utensilios limpios?","Pouvez-vous préparer mon repas séparément avec des ustensiles propres ?"],
    ["Is this cooked in the same oil as breaded foods?","¿Se cocina en el mismo aceite que los alimentos empanizados?","Est-ce cuit dans la même huile que les aliments panés ?"],
    ["The bill, please.","La cuenta, por favor.","L’addition, s’il vous plaît."]
  ],
  "Getting Around":[
    ["Where is the bus stop?","¿Dónde está la parada de autobús?","Où est l’arrêt de bus ?"],
    ["Does this bus go downtown?","¿Este autobús va al centro?","Est-ce que ce bus va au centre-ville ?"],
    ["One ticket, please.","Un boleto, por favor.","Un billet, s’il vous plaît."],
    ["Can you take me to this address?","¿Me puede llevar a esta dirección?","Pouvez-vous m’emmener à cette adresse ?"],
    ["Can you show me on the map?","¿Me puede mostrar dónde está en el mapa?","Pouvez-vous me montrer où c’est sur la carte ?"]
  ],
  "Money & Shopping":[
    ["How much does this cost?","¿Cuánto cuesta esto?","Combien ça coûte ?"],
    ["Can I pay by card?","¿Puedo pagar con tarjeta?","Puis-je payer par carte ?"],
    ["Where is the nearest ATM?","¿Dónde está el cajero automático más cercano?","Où est le distributeur le plus proche ?"]
  ],
  "Getting Help":[
    ["I need help.","Necesito ayuda.","J’ai besoin d’aide."],
    ["Where is the nearest pharmacy?","¿Dónde está la farmacia más cercana?","Où est la pharmacie la plus proche ?"],
    ["Please call an ambulance.","Llame a una ambulancia, por favor.","Appelez une ambulance, s’il vous plaît."],
    ["I lost my passport.","Perdí mi pasaporte.","J’ai perdu mon passeport."]
  ]
};
let phraseCountry, activePhrase;

function resetPhraseButton(listen){
 listen.textContent='Listen';
 listen.setAttribute('aria-pressed','false');
}
function stopPhrase(){
 if(!activePhrase)return;
 resetPhraseButton(activePhrase.listen);
 activePhrase=null;
 window.speechSynthesis.cancel();
}
function speakPhrase(translation,locale,listen){
 const same=activePhrase?.listen===listen;
 stopPhrase();
 if(same)return;
 const speech=window.speechSynthesis;
 const utterance=new SpeechSynthesisUtterance(translation);
 utterance.lang=locale;
 utterance.rate=0.88;
 const language=locale.split('-')[0];
 const matching=speech.getVoices().filter(voice=>voice.lang.toLowerCase().replace('_','-').split('-')[0]===language);
 const exact=matching.filter(voice=>voice.lang.toLowerCase().replace('_','-')===locale.toLowerCase());
 const voice=exact.find(candidate=>candidate.localService)||exact[0]||
   matching.find(candidate=>candidate.localService)||matching[0];
 if(voice)utterance.voice=voice;
 activePhrase={listen,utterance};
 listen.textContent='Stop';
 listen.setAttribute('aria-pressed','true');
 $('phrase-audio-status').textContent='';
 function finish(error){
  if(activePhrase?.utterance!==utterance)return;
  activePhrase=null;
  resetPhraseButton(listen);
  if(error)$('phrase-audio-status').textContent='Audio is unavailable for this phrase. You can still show the translation.';
 }
 utterance.onend=()=>finish(false);
 utterance.onerror=()=>finish(true);
 try{speech.speak(utterance)}catch{finish(true)}
}
function renderPhrases(){
 stopPhrase();
 const language=$('phrase-language').value;
 const locale=language==='fr'?(current.countryCode==='CA'?'fr-CA':'fr-FR'):'es-MX';
 const index=language==='fr'?2:1;
 const canSpeak=Boolean(window.speechSynthesis&&window.SpeechSynthesisUtterance);
 const list=$('phrases');
 list.replaceChildren();
 $('phrase-audio-status').textContent=canSpeak?'':'Audio is unavailable in this browser.';
 for(const [group,rows] of Object.entries(phraseGroups)){
  const details=node('details','','phrase-group');
  details.open=group==='Everyday';
  details.append(node('summary',group));
  for(const pair of rows){
   const translation=pair[index];
   const row=node('div','','phrase');
   const copy=node('div');
   const translated=node('div',translation);
   translated.lang=locale;
   copy.append(node('strong',pair[0]),translated);
   row.append(copy);
   if(canSpeak){
    const listen=button('Listen',()=>speakPhrase(translation,locale,listen),'phrase-listen');
    listen.setAttribute('aria-label','Play or stop the translation of '+pair[0]);
    listen.setAttribute('aria-pressed','false');
    row.append(listen);
   }
   details.append(row);
  }
  list.append(details);
 }
}
const emergencies={MX:'911',CA:'911',US:'911',GB:'999 or 112',AU:'000',NZ:'111',JP:'110 police · 119 fire/ambulance',TH:'191 police · 1669 medical',CH:'112'};
const eu=new Set(['AT','BE','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE']);
function renderResources(){const code=current.countryCode,em=emergencies[code]||(eu.has(code)?'112':'Check official local emergency numbers');$('emergency').textContent=em;const links=$('local-links');links.replaceChildren(anchor('Canadian Travel Advisories ↗','https://travel.gc.ca/travelling/advisories'),node('span',' · '),anchor('Canadian Embassies and Consulates ↗','https://travel.gc.ca/assistance/embassies-consulates'));const trans=$('transport-links');trans.replaceChildren(anchor('Local Taxis ↗','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Taxi '+current.name+' '+current.country)),node('span',' · '),anchor('Public Transport ↗','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Bus station '+current.name+' '+current.country)),node('span',' · '),anchor('Check Uber Availability ↗','https://www.uber.com/global/en/cities/'));if(phraseCountry!==code){
 phraseCountry=code;
 $('phrase-language').value=['FR','BE','CH'].includes(code)?'fr':'es';
 renderPhrases();
}}
function downloadItinerary(){
 const file=new Blob([itineraryDownloadText()+'\n'],{type:'text/plain;charset=utf-8'});
 const url=URL.createObjectURL(file),link=node('a');
 link.href=url;
 link.download='itinerary-'+current.id.replace(/[^a-z0-9_-]/gi,'-')+'.txt';
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function copyItinerary(){
 const content=itineraryText();
 try{
   await navigator.clipboard.writeText(content);
   $('itinerary-copy-status').textContent='Itinerary copied.';
 }catch{window.prompt('Select and copy your itinerary:',content)}
}
let installPrompt=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install-app').hidden=false});addEventListener('appinstalled',()=>{$('install-app').hidden=true;installPrompt=null});
function start(){$('install-app').onclick=async()=>{if(installPrompt){try{await installPrompt.prompt()}finally{installPrompt=null;$('install-app').hidden=true}}};for(const id of ['from-currency','to-currency']){for(const c of currencies){const o=node('option',c);o.value=c;$(id).append(o)}}$('from-currency').value='CAD';$('to-currency').value=countryCurrencies[current.countryCode]||'USD';$('city-form').addEventListener('submit',citySearch);$('add-destination').onclick=()=>{$('add-panel').hidden=!$('add-panel').hidden;if(!$('add-panel').hidden)$('city-query').focus()};for(const t of ['explore','plan','tools'])$('tab-'+t).onclick=()=>setTab(t);$('search').oninput=()=>renderPlaces(false);for(const id of ['distance','price','sort'])$(id).onchange=()=>{if(id==='distance'&&$('distance').value!=='all'&&!origin()){$('distance').value='all';$('refresh-status').textContent='Save accommodation coordinates in My Plan or enable GPS before filtering by distance.'}renderPlaces(false)};$('catalogue-import').onclick=importCatalogue;if($('catalogue-url-form'))$('catalogue-url-form').onsubmit=importFromUrl;if($('toggle-map'))$('toggle-map').onclick=()=>setMapCollapsed(!$('map-body').hidden);$('reset-map').onclick=()=>showAll(true);$('near').onclick=nearMe;setupLocation();$('clear-pin').onclick=()=>{if(!canEdit())return;lookupVersion++;locationKey='';plan().pin=null;if(!gps)$('distance').value='all';savePlan();renderPlan();renderPlaces(false);$('plan-status').textContent='Accommodation pin removed.'};for(const [id,k] of [['trip-start','start'],['trip-end','end'],['notes','notes']])$(id).oninput=()=>{plan()[k]=$(id).value;savePlan()};$('add-plan-place').onclick=()=>{const p=placesForCurrent().find(x=>x.name===$('plan-place').value);if(p)addToPlan(p)};$('custom-plan-form').onsubmit=e=>{e.preventDefault();const name=$('custom-plan').value.trim();if(name){plan().items.push({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),name,date:$('plan-date').value,time:$('plan-time').value,desc:'',url:''});$('custom-plan').value='';savePlan();drawPlanItems()}};$('share-plan').onclick=()=>shareText(current.name+' itinerary',itineraryText());$('copy-plan').onclick=copyItinerary;$('download-plan').onclick=downloadItinerary;$('itinerary-list').onclick=()=>itineraryMode('list');$('itinerary-calendar').onclick=()=>itineraryMode('calendar');$('itinerary-prev-month').onclick=()=>shiftCalendarMonth(-1);$('itinerary-next-month').onclick=()=>shiftCalendarMonth(1);$('weather-refresh').onclick=weather;$('rate-refresh').onclick=fetchRate;for(const id of ['amount','rate'])$(id).oninput=updateMoney;for(const id of ['from-currency','to-currency'])$(id).onchange=()=>{$('rate').value='';$('rate-status').textContent='';updateMoney()};for(const id of ['bill','tip-percent','split'])$(id).oninput=tip;$('phrase-language').onchange=renderPhrases;$('translate').onclick=()=>{const text=$('translate-text').value;window.open('https://translate.google.com/?sl=auto&tl='+encodeURIComponent($('translate-lang').value)+'&text='+encodeURIComponent(text)+'&op=translate','_blank','noopener')};const online=()=>{$('offline-banner').hidden=navigator.onLine};addEventListener('online',online);addEventListener('offline',online);online();initMap();render();renderPlan();renderResources();clock();setInterval(clock,30000);tip();updateMoney();if('serviceWorker'in navigator){navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{$('offline-status').textContent='Offline app shell ready. Saved places and plans work offline; maps, forecasts, rates and new discovery require internet.'}).catch(()=>{$('offline-status').textContent='Offline app setup not available in this browser.'})}else $('offline-status').textContent='Offline app installation not supported in this browser.';}
let previousDestination;
window.tripPlannerBridge={
  publicMapView:()=>{leafletView();if(map)map.invalidateSize();},
  current:()=>current,
  loadCatalogueDates,
  loadPublicDestinations,
  visibleCatalogue:()=>{const keys=new Set(cataloguePlaces().map(p=>placeKey(p.name)));return visible.filter(p=>keys.has(placeKey(p.name)));},
  directions,
  selectCataloguePlace:place=>{selected=place;drawCards();selection();},
  accountView:()=>{
    editingPlaceKey=null;
    rebuildDestinations();
    const id=isAdmin()?read('tp-current-v4','tulum'):null;
    switchDest(destinations.find(d=>d.id===id)||destinations[0],true);
    $('add-destination').hidden=!isAdmin();
    $('add-panel').hidden=true;
    $('city-results').replaceChildren();
    $('plan-status').replaceChildren();
    
  },
  localPlan:()=>isAdmin()&&JSON.parse(JSON.stringify(plans[current.id]||{start:'',end:'',hotel:'',notes:'',pin:null,items:[]})),
  localSaved:()=>isAdmin()&&current.places.filter(p=>favourites.includes(idFor(current,p))).map(p=>({...p})),
  openDestination:d=>{
    let found=destinations.find(x=>x.id===d.id);
    if(!found){
      if(!goodPoint(d.center)||!Array.isArray(d.bounds)||d.bounds.length!==4||!d.bounds.every(Number.isFinite))throw Error('Invalid destination');
      found={...d,tag:'Shared destination',description:'Explore '+d.name+' and your shared trip.',color:'#386f91',places:[]};
    }
    previousDestination=current;
    setTab('plan');
    switchDest(found,true);
    $('share-private').checked=false;
  },
  closeShared:()=>{
    $('share-private').checked=false;
    for(const id of ['custom-plan','plan-date','plan-time','search']) $(id).value='';
    for(const id of ['plan-status','selection']) $(id).replaceChildren();
    
    if(previousDestination){
      const restored=previousDestination;
      previousDestination=null;
      setTab('plan');
      switchDest(restored,true);
    }
  },
  refresh:()=>{renderPlan();renderPlaces(false);drawReference();},
  openPlan:()=>setTab('plan')
};

start();
