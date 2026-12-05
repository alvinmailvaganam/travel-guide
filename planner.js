'use strict';
const $=id=>document.getElementById(id);
const node=(tag,txt='',cls='')=>{const e=document.createElement(tag);if(txt!==''&&txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
const button=(label,fn,cls='')=>{const b=node('button',label,cls);b.type='button';b.addEventListener('click',fn);return b};
const anchor=(label,url)=>{const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{$('storage-status').textContent='Device storage unavailable or full. New changes may not survive a reload.';return false}};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const goodPoint=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
const safeUrl=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
const CATS={
 All:['All Places','✳','#216d5d','#e0eee4'],Food:['Restaurants','♨','#ac5d3e','#f5e6d9'],Street:['Street Food','◈','#aa6831','#faead4'],Vegetarian:['Vegetarian','♧','#477c41','#e3eedc'],GlutenFree:['Gluten-Free','◇','#557a38','#e8efd7'],Nightlife:['Nightlife','♫','#78558d','#eee4f3'],Dive:['Dive Bars & Pubs','♜','#74586a','#efe2e9'],Clubs:['Nightclubs','♪','#7749a6','#f0e3fa'],Wildlife:['Wildlife','♣','#347e69','#dceee5'],Nature:['Parks & Nature','♣','#34816a','#dceee5'],Culture:['Attractions & Culture','◇','#9c703a','#f4e9d6'],Beach:['Beaches','≈','#377da3','#e0eff5'],Shopping:['Shopping','▣','#986546','#f2e7d9'],Bank:['Banks & ATMs','$','#526d78','#e4ebee'],Rental:['Car Rentals','↔','#526d78','#e4ebee'],Transport:['Transportation','⇄','#526d78','#e4ebee'],Pharmacy:['Pharmacies','+','#8e5755','#f3e5e5'],Hospital:['Hospitals','✚','#a24b4b','#f4e2e1'],Essentials:['Other Essentials','+','#586c78','#e4ebee'],Saved:['★ Saved','★','#a27b39','#f5e9cf'],Visited:['✓ Visited','✓','#517b59','#e3eee3']};
const filters={
 Food:['["amenity"~"^(restaurant|fast_food|cafe|food_court|ice_cream)$"]["name"]'],
 Street:['["amenity"~"^(fast_food|food_court)$"]["name"]','["street_vendor"="yes"]["name"]'],
 Vegetarian:['["amenity"~"^(restaurant|fast_food|cafe|food_court)$"]["diet:vegetarian"~"^(yes|only)$"]["name"]','["amenity"~"^(restaurant|fast_food|cafe|food_court)$"]["diet:vegan"~"^(yes|only)$"]["name"]'],
 GlutenFree:['["amenity"~"^(restaurant|fast_food|cafe|food_court)$"]["diet:gluten_free"~"^(yes|only)$"]["name"]'],
 Nightlife:['["amenity"~"^(bar|pub|nightclub|biergarten)$"]["name"]'],
 Dive:['["amenity"="pub"]["name"]','["bar"="dive"]["name"]'],
 Clubs:['["amenity"="nightclub"]["name"]'],
 Wildlife:['["tourism"~"^(zoo|aquarium)$"]["name"]','["leisure"="nature_reserve"]["name"]','["leisure"="bird_hide"]["name"]'],
 Nature:['["leisure"~"^(park|nature_reserve|garden)$"]["name"]','["tourism"~"^(viewpoint|zoo|aquarium|attraction)$"]["name"]','["natural"~"^(cave_entrance|spring)$"]["name"]'],
 Culture:['["historic"]["name"]','["tourism"~"^(museum|gallery|artwork|attraction)$"]["name"]'],
 Beach:['["natural"="beach"]["name"]'],
 Shopping:['["shop"~"^(supermarket|mall|department_store|convenience|gift)$"]["name"]','["amenity"="marketplace"]["name"]'],
 Bank:['["amenity"~"^(bank|atm)$"]'],
 Rental:['["amenity"="car_rental"]["name"]'],
 Transport:['["amenity"~"^(bus_station|ferry_terminal)$"]["name"]','["railway"="station"]["name"]'],
 Pharmacy:['["amenity"="pharmacy"]["name"]'],Hospital:['["amenity"="hospital"]["name"]'],
 Essentials:['["amenity"~"^(police|toilets|post_office)$"]["name"]']
};
const countryCurrencies={MX:'MXN',CA:'CAD',US:'USD',GB:'GBP',JP:'JPY',AU:'AUD',NZ:'NZD',CH:'CHF',SE:'SEK',NO:'NOK',DK:'DKK',PL:'PLN',CZ:'CZK',HU:'HUF',RO:'RON',TR:'TRY',BR:'BRL',IN:'INR',TH:'THB',CN:'CNY',HK:'HKD',SG:'SGD',MY:'MYR',KR:'KRW',PH:'PHP',ID:'IDR',ZA:'ZAR',IL:'ILS',IS:'ISK',AT:'EUR',BE:'EUR',HR:'EUR',CY:'EUR',EE:'EUR',FI:'EUR',FR:'EUR',DE:'EUR',GR:'EUR',IE:'EUR',IT:'EUR',LV:'EUR',LT:'EUR',LU:'EUR',MT:'EUR',NL:'EUR',PT:'EUR',SK:'EUR',SI:'EUR',ES:'EUR'};
const currencies=['CAD','MXN','USD','EUR','GBP','AUD','BRL','CHF','CNY','CZK','DKK','HKD','HUF','IDR','ILS','INR','ISK','JPY','KRW','MYR','NOK','NZD','PHP','PLN','RON','SEK','SGD','THB','TRY','ZAR'];
const bboxOf=(lat,lon,km=12)=>{const dy=km/111,dx=Math.min(1.5,dy/Math.max(.15,Math.cos(lat*Math.PI/180)));return [Math.max(-180,lon-dx),Math.max(-85,lat-dy),Math.min(180,lon+dx),Math.min(85,lat+dy)]};
const dist=(a,b)=>{const r=Math.PI/180,dLat=(b[0]-a[0])*r,dLon=(b[1]-a[1])*r;const h=Math.sin(dLat/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLon/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)))};
function curatedTags(p){const name=norm(p[1]),desc=norm(p[2]),c=p[0],tags=[c];if(c==='Vegetarian')tags.push('Food');if(c==='Food'&&/taco|taquer|street food|food truck|antojito/.test(name+' '+desc))tags.push('Street');if(c==='Nature'&&/wildlife|turtle|lagoon|biosphere|reserve/.test(name+' '+desc))tags.push('Wildlife');if(c==='Essentials'){if(/bank|atm|banamex/.test(name))tags.push('Bank');if(/rental/.test(name))tags.push('Rental');if(/supermarket/.test(desc))tags.push('Shopping');if(/ado|ferry|terminal/.test(name))tags.push('Transport')}if(c==='Food'&&/mercado/.test(name))tags.push('Shopping');return tags}
function osmTags(t){const a=t.amenity||'',n=t.natural||'',l=t.leisure||'',v=t.tourism||'',s=t.shop||'',result=[];const push=(...x)=>result.push(...x);if(/^(restaurant|fast_food|cafe|food_court|ice_cream)$/.test(a)){push('Food');if(/^(fast_food|food_court)$/.test(a)||t.street_vendor==='yes')push('Street');if(['yes','only'].includes(t['diet:vegetarian'])||['yes','only'].includes(t['diet:vegan']))push('Vegetarian');if(['yes','only'].includes(t['diet:gluten_free']))push('GlutenFree')}if(/^(bar|pub|nightclub|biergarten)$/.test(a)){push('Nightlife');if(a==='pub'||t.bar==='dive')push('Dive');if(a==='nightclub')push('Clubs')}if(n==='beach')push('Beach');if(t.historic||/^(museum|gallery|artwork|attraction)$/.test(v))push('Culture');if(/^(park|nature_reserve|garden|bird_hide)$/.test(l)||/^(viewpoint|zoo|aquarium|attraction)$/.test(v)||/^(cave_entrance|spring)$/.test(n))push('Nature');if(/^(zoo|aquarium)$/.test(v)||/^(nature_reserve|bird_hide)$/.test(l))push('Wildlife');if(s||a==='marketplace')push('Shopping');if(/^(bank|atm)$/.test(a))push('Bank');if(a==='car_rental')push('Rental');if(/^(bus_station|ferry_terminal)$/.test(a)||t.railway==='station')push('Transport');if(a==='pharmacy')push('Pharmacy');if(a==='hospital')push('Hospital');if(!result.length)push('Essentials');return [...new Set(result)]}
const pretty=s=>String(s||'').replace(/_/g,' ').replace(/;/g,', ').trim();
function osmPlace(el){const t=el.tags||{},point=[el.lat??el.center?.lat,el.lon??el.center?.lon];if(!goodPoint(point)||!['node','way','relation'].includes(el.type)||!Number.isSafeInteger(el.id))return null;const name=String(t.name||((t.amenity==='atm'||t.amenity==='bank')&&(t.operator||t.brand)?(t.operator||t.brand)+' '+t.amenity.toUpperCase():t.amenity==='atm'?'ATM': '')).trim().slice(0,180);if(!name)return null;const tags=osmTags(t),kind=pretty(t.amenity||t.historic||t.tourism||t.leisure||t.natural||t.shop||t.railway||'point of interest');let desc=kind.charAt(0).toUpperCase()+kind.slice(1)+' mapped in this area.';if(t.cuisine)desc+=' Cuisine: '+pretty(t.cuisine)+'.';if(tags.includes('Vegetarian'))desc+=' Vegetarian or vegan options are tagged; confirm with the venue.';if(tags.includes('GlutenFree'))desc+=' Gluten-free options are tagged; confirm ingredients and cross-contact precautions.';if(t.description)desc+=' '+String(t.description).slice(0,160);if(t['addr:street'])desc+=' On '+String(t['addr:street']).slice(0,90)+'.';const price=String(t.price_range||t['price:range']||'').toLowerCase();return {name,desc,tags,point,source:'https://www.openstreetmap.org/'+el.type+'/'+el.id,website:safeUrl(t.website||t['contact:website']),hours:String(t.opening_hours||'').slice(0,150),price:['cheap','budget','low','$','€'].includes(price)?'budget':['moderate','medium','$$','€€'].includes(price)?'moderate':['expensive','high','$$$','€€€','$$$$'].includes(price)?'expensive':'unknown',photo:typeof t.wikimedia_commons==='string'&&t.wikimedia_commons.startsWith('File:')?t.wikimedia_commons.slice(5):'',osm:true,identity:el.type+'/'+el.id}}
const builtin=DESTINATIONS.map(d=>{const bounds=d.bbox.split(',').map(Number),center=[(bounds[1]+bounds[3])/2,(bounds[0]+bounds[2])/2];return {id:d.id,name:d.name,region:d.region,tag:d.tag,description:d.intro,color:d.color,bounds,center,country:'Mexico',countryCode:'MX',timezone:'America/Cancun',places:d.places.map(p=>{const co=PLACE_COORDS[p[1]];return {name:p[1],desc:p[2],address:p[4]||'',recommendation:p[5],tags:curatedTags(p),point:goodPoint(co)?co.slice(0,2):null,source:co?.[2]||'',website:safeUrl(p[3]),price:'unknown',hours:'',osm:false}})}});
let localCities=read('tp-cities-v4',[]);if(!Array.isArray(localCities))localCities=[];localCities=localCities.filter(d=>d&&typeof d.id==='string'&&typeof d.name==='string'&&goodPoint(d.center)&&Array.isArray(d.bounds)&&d.bounds.length===4&&d.bounds.every(Number.isFinite)).map(d=>({...d,places:[]}));
let destinations=[...builtin],current=destinations[0],category='All',selected=null,visible=[],map=null,layer=null,referenceLayer=null,markers=new Map(),mapMode='normal',gps=null,busy=false,tab='explore';
let discoveries=read('tp-discoveries-v4',{});if(!discoveries||typeof discoveries!=='object'||Array.isArray(discoveries))discoveries={};
let favourites=read('btm-favourites',[]);if(!Array.isArray(favourites))favourites=[];
let visited=read('tp-visited-v4',[]);if(!Array.isArray(visited))visited=[];
let plans=read('tp-plans-v4',{});if(!plans||typeof plans!=='object'||Array.isArray(plans))plans={};
const idFor=(d,p)=>d.id+'|'+p.name;
const activeCloud=()=>window.tripCloud?.active?.destination?.id===current.id?window.tripCloud.active:null;
const isAdmin=()=>window.tripCloud?.admin===true;
const canRefreshPlaces=()=>isAdmin()||Boolean(activeCloud());
const canEdit=()=>isAdmin()||window.tripCloud?.active?.role==='editor';
const isSaved=p=>activeCloud()?activeCloud().plan.savedPlaces.some(x=>norm(x.name)===norm(p.name)):isAdmin()&&favourites.includes(idFor(current,p));
const placesForCurrent=()=>{const base=current.places;const extra=activeCloud()?.plan.savedPlaces||[];return [...base,...extra.filter(p=>!base.some(x=>norm(x.name)===norm(p.name)))];};
const isVisited=p=>isAdmin()&&visited.includes(idFor(current,p));
function persistDiscoveries(){return write('tp-discoveries-v4',discoveries)}
function addPlace(d,p,remember=true){if(!p||typeof p.name!=='string'||typeof p.desc!=='string'||!Array.isArray(p.tags)||!p.tags.some(t=>CATS[t]))return false;let old=d.places.find(x=>p.identity&&x.identity===p.identity||norm(x.name)===norm(p.name)&&(!x.point||!p.point||dist(x.point,p.point)<.3));if(old){let changed=false;if(!old.point&&goodPoint(p.point)){old.point=p.point;old.source=p.source;changed=true}for(const tag of p.tags)if(!old.tags.includes(tag)){old.tags.push(tag);changed=true}for(const k of ['hours','website','photo','price'])if((!old[k]||old[k]==='unknown')&&p[k]&&p[k]!=='unknown'){old[k]=p[k];changed=true}if(changed&&remember){const list=discoveries[d.id]||=[];const i=list.findIndex(x=>x.name===old.name);if(i>=0)list[i]={...old};else list.push({...old})}return false}if(d.places.length>=1200)return false;d.places.push(p);if(remember)(discoveries[d.id]||=[]).push(p);return true}
for(const d of [...builtin,...localCities]){const list=discoveries[d.id];if(Array.isArray(list))for(const p of list.slice(0,1200))addPlace(d,p,false)}
// Migrate local discoveries from the previous version.
const legacy=read('trip-planner-discovered-v1',[]);if(Array.isArray(legacy)){for(const r of legacy){const d=destinations.find(x=>x.id===r?.id),p=r?.place;if(d&&Array.isArray(p)&&goodPoint(r.point))addPlace(d,{name:p[1],desc:p[2],tags:curatedTags(p),point:r.point.slice(0,2),source:safeUrl(p[3]),price:'unknown',hours:'',osm:true})}if(legacy.length&&persistDiscoveries())try{localStorage.removeItem('trip-planner-discovered-v1')}catch{}}
const plan=()=>{if(activeCloud())return activeCloud().plan;if(!isAdmin())return {start:'',end:'',hotel:'',notes:'',pin:null,items:[]};const p=plans[current.id]||={start:'',end:'',notes:'',hotel:'',pin:null,items:[]};if(!Array.isArray(p.items))p.items=[];return p};
const savePlan=()=>!canEdit()?false:activeCloud()?window.tripCloud.markDirty():write('tp-plans-v4',plans);
const origin=()=>gps|| (goodPoint(plan().pin)?plan().pin:null);
const mapQuery=p=>p.point?p.point.join(','):p.name+' '+current.name+' '+current.country;
const google=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapQuery(p));
const directions=p=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(mapQuery(p));
function formatDistance(p){const o=origin();if(!o||!goodPoint(p.point))return '';const km=dist(o,p.point);return km<1?Math.round(km*1000)+' m away':km.toFixed(1)+' km away'}
function destRender(){const el=$('dest-list');el.replaceChildren();for(const d of destinations){const b=button('',()=>switchDest(d),'dest'+(d===current?' active':''));b.style.setProperty('--tone',d.color||'#386f91');b.setAttribute('aria-pressed',String(d===current));b.append(node('small',d.region),node('strong',d.name),node('small',d.tag||'Explore nearby →'));el.append(b)}}
function switchDest(d, sharedView=false){if(d.id!==current.id&&window.tripCloud&&!window.tripCloud.leaveForDestination(d.id))return;$('plan-date').value='';$('plan-time').value='';current=d;if(!sharedView&&isAdmin())write('tp-current-v4',d.id);gps=null;category='All';selected=null;$('search').value='';$('distance').value='all';$('price').value='all';$('refresh-status').textContent='';$('near').setAttribute('aria-pressed','false');$('near').textContent='◎ Near Me';$('weather-data').replaceChildren(node('p','Select Update forecast for this destination.','muted'));$('weather-status').textContent='';$('rate-status').textContent='';$('rate').value='';$('to-currency').value=countryCurrencies[d.countryCode]||'USD';updateMoney();render(!sharedView);renderPlan();renderResources();clock();if(!sharedView&&tab==='explore'&&map)showAll(true)}
function render(fitMap=true){destRender();$('region').textContent=current.region;$('dest-name').textContent=current.name;$('intro').textContent=current.description||'Discover local places, save favourites and plan your day.';renderFilters();renderPlaces(fitMap)}
function renderFilters(){const e=$('filters');e.replaceChildren();for(const [c,theme] of Object.entries(CATS)){const b=button(theme[0],()=>{category=c;selected=null;renderFilters();renderPlaces(true)},'filter'+(category===c?' active':'')+(['Vegetarian','GlutenFree'].includes(c)?' veg':''));b.setAttribute('aria-pressed',String(c===category));e.append(b)}}
function matching(p){return category==='All'||category==='Saved'&&isSaved(p)||category==='Visited'&&isVisited(p)||p.tags.includes(category)}
function renderPlaces(fit=false){updateDiscoveryControls();const q=norm($('search').value),radius=$('distance').value,price=$('price').value,o=origin();visible=placesForCurrent().filter(p=>matching(p)&&(!q||norm(p.name+' '+p.desc+' '+(p.address||'')).includes(q))&&(price==='all'||(p.price||'unknown')===price)&&(radius==='all'||(o&&goodPoint(p.point)&&dist(o,p.point)<=Number(radius))));if(o&&$('sort').value==='distance')visible.sort((a,b)=>(goodPoint(a.point)?dist(o,a.point):Infinity)-(goodPoint(b.point)?dist(o,b.point):Infinity));else if($('sort').value==='name')visible.sort((a,b)=>a.name.localeCompare(b.name));if(selected&&!visible.includes(selected))selected=null;selection();$('count').textContent=visible.length+' places · '+placesForCurrent().length+' in this guide';$('origin-status').textContent=gps?'Distances from current GPS position (straight-line).':goodPoint(plan().pin)?'Distances from your private accommodation pin (straight-line).':'Enter accommodation coordinates in My Plan or use Near Me to calculate distances.';drawCards();if(fit)showAll(true);else{drawPins();if(mapMode==='normal')$('map-status').textContent=markers.size+' mapped places · Select a pin or listing.'}}
function shareText(title,text){if(navigator.share){navigator.share({title,text}).catch(e=>{if(e.name!=='AbortError')copyText(text)});}else copyText(text)}
async function copyText(text){try{await navigator.clipboard.writeText(text);$('share-status').textContent='Copied to clipboard.'}catch{window.prompt('Copy this text:',text)}}
function photoButton(p,container){
 if(!p.photo){container.append(anchor('Photos ↗',google(p)));return;}
 const b=button('Show Photo',async()=>{
   b.disabled=true;b.textContent='Loading Photo…';
   try{
     const data=await jsonFetch('https://commons.wikimedia.org/w/api.php?origin=*&action=query&format=json&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=480&titles='+encodeURIComponent('File:'+p.photo),{},15000);
     const page=Object.values(data.query?.pages||{})[0],im=page?.imageinfo?.[0],meta=im?.extmetadata||{},license=meta.LicenseShortName?.value||'',licenseURL=safeUrl(meta.LicenseUrl?.value),src=safeUrl(im?.thumburl);
     if(!src||!new URL(src).hostname.endsWith('.wikimedia.org')||!license||!/^(CC|Public domain)/i.test(license))throw Error('Attribution unavailable');
     const photo=node('div'),img=node('img');img.src=src;img.loading='lazy';img.alt=p.name+' — Wikimedia Commons image';img.className='card-photo';photo.append(img);
     const textOnly=v=>new DOMParser().parseFromString(String(v||''),'text/html').body.textContent.trim().slice(0,200);
     const attribution=node('p',textOnly(meta.Artist?.value||'Wikimedia Commons contributor')+' · '+license,'muted');
     if(licenseURL)attribution.append(document.createTextNode(' · '),anchor('License',licenseURL));
     attribution.append(document.createTextNode(' · '),anchor('Image Source',safeUrl(im.descriptionurl)||'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.photo)));
     photo.append(attribution);container.parentElement.insertBefore(photo,container);b.remove();
   }catch{b.replaceWith(anchor('Photo Source ↗','https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.photo)))}
 },'photo-button');container.append(b)
}
function drawCards(){const root=$('places');root.replaceChildren();if(!visible.length){root.append(node('p','No matching places. Try Refresh places, another category or a wider distance filter.','notice'));return}for(const p of visible){const t=CATS[p.tags.find(x=>!['Food','Nature','Nightlife','Essentials'].includes(x))||p.tags[0]]||CATS.Essentials,card=node('article','','place'+(p===selected?' chosen':'')+(isVisited(p)?' visited':'')),icon=node('div',t[1],'symbol');icon.style.setProperty('--tone',t[2]);icon.style.setProperty('--soft',t[3]);icon.setAttribute('aria-hidden','true');const info=node('div');info.append(node('p',p.tags.filter(x=>CATS[x]).map(x=>CATS[x][0]).slice(0,3).join(' · ')+(p.osm?' · Map discovery':''),'category'),node('h3',p.name),node('p',p.desc));if(p.address)info.append(node('p',p.address,'muted'));const meta=node('div','','meta');const dd=formatDistance(p);if(dd)meta.append(node('span',dd));meta.append(node('span',p.hours?'Hours: '+p.hours:'Hours not listed'),node('span',p.price&&p.price!=='unknown'?'Price: '+p.price:'Price not listed'));if(isVisited(p))meta.append(node('span','Visited'));info.append(meta);const actions=node('div','','actions'),s=button(isSaved(p)?'★ Saved':'☆ Save',()=>{const cloud=activeCloud();if(cloud){const list=cloud.plan.savedPlaces;cloud.plan.savedPlaces=isSaved(p)?list.filter(x=>norm(x.name)!==norm(p.name)):[...list,window.tripCloud.cleanPlace(p)];savePlan();}else{const k=idFor(current,p);favourites=isSaved(p)?favourites.filter(x=>x!==k):[...favourites,k];write('btm-favourites',favourites);}renderPlaces(category==='Saved')});s.disabled=!canEdit();s.setAttribute('aria-pressed',String(isSaved(p)));const v=button(isVisited(p)?'✓ Visited':'Mark Visited',()=>{const k=idFor(current,p);visited=isVisited(p)?visited.filter(x=>x!==k):[...visited,k];write('tp-visited-v4',visited);renderPlaces(category==='Visited')});v.disabled=!isAdmin();v.setAttribute('aria-pressed',String(isVisited(p)));const add=button('+ Plan',()=>addToPlan(p));add.disabled=!canEdit();actions.append(button('⌖ Map',()=>selectPlace(p,true)),s,v,add,button('Share',()=>shareText(p.name,p.name+'\n'+p.desc+'\n'+google(p))),anchor('Directions ↗',directions(p)));if(safeUrl(p.website))actions.append(anchor('Website ↗',p.website));else if(safeUrl(p.source))actions.append(anchor('Map Source ↗',p.source));if(safeUrl(p.recommendation?.[1]))actions.append(anchor('Recommended by '+p.recommendation[0]+' ↗',p.recommendation[1]));photoButton(p,actions);info.append(actions);card.append(icon,info);root.append(card)}}
function initMap(){if(!window.L){$('map-status').textContent='Map library unavailable. Lists and saved planning data still work.';return}map=L.map('map',{scrollWheelZoom:false});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);layer=L.layerGroup().addTo(map);referenceLayer=L.layerGroup().addTo(map)}
function leafletView(){if(window.tripGoogleMap?.active())return;$('map').hidden=false;mapMode='normal';if(map)map.invalidateSize()}
function pinIcon(symbol,color,cls=''){const e=node('div',symbol,'pin '+cls);e.style.setProperty('--tone',color);return L.divIcon({html:e,className:'custom-pin',iconSize:[30,30],iconAnchor:[15,15],popupAnchor:[0,-15]})}
function drawPins(){if(!map)return;layer.clearLayers();markers.clear();for(const p of visible){if(!goodPoint(p.point))continue;const t=CATS[p.tags[0]]||CATS.Essentials,m=L.marker(p.point,{title:p.name,alt:p.name,icon:pinIcon(t[1],t[2],p===selected?'highlight':'')}).addTo(layer);const pop=node('div');pop.append(node('h3',p.name),node('p',p.desc));if(p.address)pop.append(node('p',p.address));pop.append(anchor('Directions ↗',directions(p)));m.bindPopup(pop);m.on('click',()=>{selected=p;drawCards();selection()});markers.set(p,m)}drawReference();legend()}
function drawReference(){if(!map)return;referenceLayer.clearLayers();if(goodPoint(plan().pin))L.marker(plan().pin,{icon:pinIcon('H','#163e3b','ref'),title:'Private accommodation pin'}).addTo(referenceLayer).bindPopup(node('p','Your accommodation reference'));if(goodPoint(gps))L.circleMarker(gps,{radius:9,color:'#fff',weight:3,fillColor:'#2678c9',fillOpacity:1}).addTo(referenceLayer).bindPopup('Your GPS position')}
function legend(){const root=$('legend');root.replaceChildren();for(const c of new Set(visible.filter(p=>goodPoint(p.point)).map(p=>p.tags[0]))){const span=node('span'),i=node('i');i.style.setProperty('--tone',(CATS[c]||CATS.Essentials)[2]);span.append(i,document.createTextNode((CATS[c]||CATS.Essentials)[0]));root.append(span)}}
function selection(){const e=$('selection');e.hidden=!selected;if(!selected)return;e.replaceChildren(node('h3',selected.name),node('p',selected.desc),anchor('Open Google Maps ↗',google(selected)))}
function showAll(fit=false){selected=null;selection();leafletView();drawCards();drawPins();if(map&&fit){const points=visible.filter(p=>goodPoint(p.point)).map(p=>p.point);const o=origin();if(o)points.push(o);if(points.length)map.fitBounds(L.latLngBounds(points).pad(.15),{maxZoom:14,padding:[15,15]});else map.setView(current.center,12)}$('map-status').textContent=map?markers.size+' mapped places · Select a pin or a listing. Unmapped places use a Google Maps search.':'Map unavailable; use Directions on the listings.'}
function selectPlace(p,scroll=false){selected=p;drawCards();selection();if(map&&goodPoint(p.point)){leafletView();drawPins();map.setView(p.point,15);markers.get(p)?.openPopup();$('map-status').textContent='Selected: '+p.name+' · Verify the actual entrance.'}else{mapMode='search';$('map-status').textContent='This place has no mapped pin. Use Directions to find it.'}if(scroll&&matchMedia('(max-width:780px)').matches)$('map-panel').scrollIntoView({behavior:'smooth'})}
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
function discoveryBounds(){let b=map&&mapMode==='normal'&&map.getZoom()!==undefined?map.getBounds():null;const o=origin();let [w,s,e,n]=b?[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()]:current.bounds;if(o&&$('distance').value!=='all'){const r=bboxOf(o[0],o[1],Number($('distance').value));[w,s,e,n]=r}w=Math.max(-180,w);e=Math.min(180,e);s=Math.max(-85,s);n=Math.min(85,n);if(e-w>.45||n-s>.45)throw Error('Zoom into a smaller area to search.');if(!(w<e&&s<n))throw Error('Move the map to a valid area.');return [s,w,n,e].map(x=>+x.toFixed(6))}
function queryFor(b,c){const fs=c==='All'?[...new Set(Object.values(filters).flat())]:filters[c];if(!fs)throw Error('Choose a discovery category other than Saved or Visited.');return '[out:json][timeout:22];('+fs.map(f=>'nwr'+f+'('+b.join(',')+');').join('')+');out center 600;'}
async function jsonFetch(url,options={},timeout=30000){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const r=await fetch(url,{...options,signal:controller.signal});if(!r.ok)throw Error('Service returned '+r.status);return await r.json()}finally{clearTimeout(timer)}}
function updateDiscoveryControls(){
 const allowed=canRefreshPlaces();
 window.tripGoogleMap?.updateAccess();
 $('refresh').hidden=!allowed;
 $('refresh-help').hidden=!allowed;

}
async function refreshPlaces(withDescriptions=false){if(busy||!canRefreshPlaces())return;if(window.tripGoogleMap?.active())return window.tripGoogleMap.search(category,withDescriptions);if(withDescriptions)return;const trip=activeCloud();if(!navigator.onLine){$('refresh-status').textContent='Offline. Your saved guide is available, but discovery requires internet.';return}const d=current,c=category;let b,q;try{b=discoveryBounds();q=queryFor(b,c)}catch(e){$('refresh-status').textContent=e.message;return}busy=true;$('refresh').disabled=true;$('refresh').textContent='Searching…';$('refresh-status').textContent='Searching the map area for more places…';try{const data=await jsonFetch('https://overpass.private.coffee/api/interpreter',{method:'POST',body:new URLSearchParams({data:q}),cache:'no-store'},35000);if(!canRefreshPlaces()||(!isAdmin()&&activeCloud()!==trip))return;if(!Array.isArray(data.elements)||data.remark)throw Error('Incomplete map response');const center=[(b[0]+b[2])/2,(b[1]+b[3])/2];let result=data.elements.map(osmPlace).filter(p=>p&&p.point[0]>=b[0]&&p.point[0]<=b[2]&&p.point[1]>=b[1]&&p.point[1]<=b[3]&&(c==='All'||p.tags.includes(c))).sort((a,b)=>dist(a.point,center)-dist(b.point,center));let added=0;for(const p of result){if(added>=75)break;if(addPlace(d,p))added++}persistDiscoveries();if(current===d){selected=null;leafletView();renderPlaces(false);$('map-status').textContent=markers.size+' mapped places · Select a pin.';$('refresh-status').textContent=added?added+' new places added from OpenStreetMap. Refresh another category or area for more.':'No new places found. Existing locations may have received updated map details.'}else $('refresh-status').textContent='Discovery finished for '+d.name+'.'}catch(e){$('refresh-status').textContent='Map search failed or timed out. Existing places remain available. Try a smaller area or another category.'}finally{busy=false;$('refresh').disabled=false;$('refresh').textContent='↻ Refresh Places'}}
async function citySearch(e){e.preventDefault();if(!isAdmin())return;const q=$('city-query').value.trim(),r=$('city-results');if(q.length<2)return;r.replaceChildren(node('p','Searching cities…','muted'));try{const data=await jsonFetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=8&language=en&format=json',{},15000);r.replaceChildren();if(!data.results?.length){r.append(node('p','No matches. Try a city name rather than a full street address.','muted'));return}for(const x of data.results){if(!goodPoint([x.latitude,x.longitude]))continue;const label=[x.name,x.admin1,x.country].filter(Boolean).join(', ');r.append(button(label,()=>{let d=destinations.find(a=>a.id==='city-'+x.id||norm(a.name)===norm(x.name)&&a.countryCode===x.country_code);if(!d){d={id:'city-'+x.id,name:x.name,region:[x.admin1,x.country].filter(Boolean).join(' · '),tag:'Custom destination',description:'Explore '+x.name+' using map discovery, local guides and travel tools.',country:x.country||'',countryCode:x.country_code||'',timezone:x.timezone||'',color:'#386f91',center:[x.latitude,x.longitude],bounds:bboxOf(x.latitude,x.longitude,12),places:[]};destinations.push(d);if(!isAdmin())return;localCities.push(d);write('tp-cities-v4',localCities.map(({places,...rest})=>rest))}switchDest(d);$('add-panel').hidden=true;r.replaceChildren();setTab('explore');if(map)map.setView(d.center,13);refreshPlaces()},'result-btn'))}}catch{r.replaceChildren(node('p','City search unavailable. Try again when connected.','notice'))}}
function renderPlan(){const p=plan();$('trip-start').value=p.start||'';$('trip-end').value=p.end||'';displayLocation();$('notes').value=p.notes||'';$('plan-date').value=$('plan-date').value||p.start||'';const choices=$('plan-place');choices.replaceChildren(node('option','Select a saved place'));choices.firstChild.value='';for(const x of placesForCurrent().filter(isSaved)){const o=node('option',x.name);o.value=x.name;choices.append(o)}drawPlanItems()}
function drawPlanItems(){const root=$('plan-items'),items=plan().items;root.replaceChildren();if(!items.length){root.append(node('p','No activities yet. Use + Plan on a listing or add a saved place.','muted'));return}for(const item of [...items].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||(a.time||'99').localeCompare(b.time||'99'))){const el=node('article','','plan-item'),row=node('div','','row between'),heading=node('strong',item.name);row.append(heading,button('Remove',()=>{plan().items=plan().items.filter(i=>i.id!==item.id);savePlan();drawPlanItems()}));const date=node('input');date.type='date';date.value=item.date||'';date.setAttribute('aria-label','Activity date');date.onchange=()=>{item.date=date.value;savePlan();drawPlanItems()};const time=node('input');time.type='time';time.value=item.time||'';time.setAttribute('aria-label','Activity time');time.onchange=()=>{item.time=time.value;savePlan();drawPlanItems()};const controls=node('div','','row');controls.append(date,time);el.append(row,controls);if(item.desc)el.append(node('p',item.desc));if(item.url&&safeUrl(item.url))el.append(anchor('Directions ↗',item.url));root.append(el)}}
function addToPlan(p){if(!canEdit())return;const pp=plan();pp.items.push({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),name:p.name,desc:p.desc,date:$('plan-date').value||pp.start||'',time:$('plan-time').value||'',url:directions(p)});savePlan();renderPlan();setTab('plan');$('plan-status').textContent=p.name+' added. Adjust its date and time below.'}
function itineraryText(){const p=plan(),include=$('share-private').checked;let lines=[current.name+' · Trip Planner'];if(include){if(p.start||p.end)lines.push((p.start||'')+' – '+(p.end||''));if(p.hotel)lines.push('Accommodation: '+p.hotel);if(p.notes)lines.push(p.notes)}for(const i of [...p.items].sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.time||'').localeCompare(b.time||''))){lines.push((include?[i.date,i.time].filter(Boolean).join(' ')+' ':'')+i.name+(i.url?'\n'+i.url:''))}return lines.join('\n\n')}
function setTab(t){tab=t;for(const name of ['explore','plan','tools']){$(name+'-view').hidden=name!==t;const b=$('tab-'+name);b.classList.toggle('active',name===t);b.setAttribute('aria-selected',String(name===t))}if(t==='explore'){if(map){map.invalidateSize();drawPins()}}if(t==='plan')renderPlan();if(t==='tools'){renderResources();clock()}}
function clock(){const f=(tz)=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:tz,hour:'2-digit',minute:'2-digit',hour12:false,timeZoneName:'short'}).format(new Date())}catch{return 'Unknown'}};$('clock').textContent=current.name+': '+(current.timezone?f(current.timezone):'time zone unavailable')+' · Toronto: '+f('America/Toronto')}
function weatherLabel(code){if(code===0)return 'Clear';if(code<=3)return 'Partly cloudy';if(code<=48)return 'Fog';if(code<=57)return 'Drizzle';if(code<=67)return 'Rain';if(code<=77)return 'Snow';if(code<=82)return 'Showers';if(code<=86)return 'Snow showers';return 'Thunderstorms'}
async function weather(){const d=current;$('weather-status').textContent='Loading forecast…';$('weather-refresh').disabled=true;try{const [lat,lon]=d.center;const f=await jsonFetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7',{},20000);if(!f.current||!f.daily)throw Error('Unavailable');if(d!==current)return;d.timezone=f.timezone||d.timezone;clock();const root=$('weather-data');root.replaceChildren(node('div',Math.round(f.current.temperature_2m)+'°C · '+weatherLabel(f.current.weather_code),'big'),node('p','Wind '+Math.round(f.current.wind_speed_10m)+' km/h · '+d.name,'muted'));const days=node('div','','days');f.daily.time.forEach((day,i)=>{const c=node('div','','day');c.append(node('div',new Date(day+'T12:00:00').toLocaleDateString('en-CA',{weekday:'short'})),node('strong',Math.round(f.daily.temperature_2m_max[i])+'°'),node('div',Math.round(f.daily.temperature_2m_min[i])+'°'),node('div',weatherLabel(f.daily.weather_code[i])),node('div',f.daily.precipitation_probability_max[i]==null?'Rain —':f.daily.precipitation_probability_max[i]+'% rain'));days.append(c)});root.append(days);$('weather-status').textContent='Forecast: Open-Meteo. Not an official weather warning service.'}catch{$('weather-status').textContent='Forecast unavailable. Internet access is required.'}finally{$('weather-refresh').disabled=false}}
function updateMoney(){const a=Number($('amount').value),r=Number($('rate').value),to=$('to-currency').value;$('money-answer').textContent=$('amount').value!==''&&a>=0&&r>0&&Number.isFinite(a*r)?new Intl.NumberFormat('en-CA',{style:'currency',currency:to,currencyDisplay:'code'}).format(a*r):'Enter a rate or fetch latest.'}
async function fetchRate(){const from=$('from-currency').value,to=$('to-currency').value;$('rate-status').textContent='Loading exchange rate…';$('rate-refresh').disabled=true;try{if(from===to){$('rate').value=1;$('rate-status').textContent='Same currency.';updateMoney();return}const d=await jsonFetch('https://api.frankfurter.dev/v1/latest?base='+from+'&symbols='+to,{},15000);if(!(d.rates?.[to]>0))throw Error('No rate');if(from!==$('from-currency').value||to!==$('to-currency').value)return;$('rate').value=d.rates[to];$('rate-status').textContent='Reference rate dated '+d.date+' · Frankfurter. Not a live bank/ATM quote.';updateMoney()}catch{$('rate-status').textContent='Rate unavailable. Enter a manual rate from your bank.'}finally{$('rate-refresh').disabled=false}}
function tip(){const b=Number($('bill').value),t=Number($('tip-percent').value),n=Math.max(1,Math.floor(Number($('split').value)||1));if(!Number.isFinite(b*t)||b<0||t<0){$('tip-answer').textContent='Enter valid amounts.';return}$('tip-answer').textContent='Tip '+(b*t/100).toFixed(2)+' · Total '+(b*(1+t/100)).toFixed(2)+' · Each '+(b*(1+t/100)/n).toFixed(2)}
const phrases={MX:[['Hello','Hola'],['Thank you','Gracias'],['How much?','¿Cuánto cuesta?'],['Where is the ATM?','¿Dónde está el cajero automático?'],['I need vegetarian food','Necesito comida vegetariana.'],['I have celiac disease. No wheat or cross-contact.','Tengo enfermedad celíaca. Sin trigo ni contaminación cruzada.'],['Please call an ambulance','Por favor, llame a una ambulancia.']],FR:[['Hello','Bonjour'],['Thank you','Merci'],['How much?','Combien ça coûte ?'],['Where is the ATM?','Où est le distributeur ?'],['I need gluten-free food','J’ai besoin de nourriture sans gluten.'],['Please call an ambulance','Appelez une ambulance, s’il vous plaît.']]};
const emergencies={MX:'911',CA:'911',US:'911',GB:'999 or 112',AU:'000',NZ:'111',JP:'110 police · 119 fire/ambulance',TH:'191 police · 1669 medical',CH:'112'};
const eu=new Set(['AT','BE','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE']);
function renderResources(){const code=current.countryCode,em=emergencies[code]||(eu.has(code)?'112':'Check official local emergency numbers');$('emergency').textContent=em;const links=$('local-links');links.replaceChildren(anchor('Canadian Travel Advisories ↗','https://travel.gc.ca/travelling/advisories'),node('span',' · '),anchor('Canadian Embassies and Consulates ↗','https://travel.gc.ca/assistance/embassies-consulates'));const trans=$('transport-links');trans.replaceChildren(anchor('Local Taxis ↗','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Taxi '+current.name+' '+current.country)),node('span',' · '),anchor('Public Transport ↗','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Bus station '+current.name+' '+current.country)),node('span',' · '),anchor('Check Uber Availability ↗','https://www.uber.com/global/en/cities/'));const list=$('phrases');list.replaceChildren();const set=phrases[code]||(['ES','AR','CO','CL','PE','CR'].includes(code)?phrases.MX:[]);if(!set.length)list.append(node('p','Use the translator below for the local language.','muted'));for(const pair of set){const e=node('div','','phrase');e.append(node('strong',pair[0]),node('div',pair[1]));list.append(e)}}
function downloadItinerary(){
 const file=new Blob([itineraryText()+'\n'],{type:'text/plain;charset=utf-8'});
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
function start(){$('install-app').onclick=async()=>{if(installPrompt){try{await installPrompt.prompt()}finally{installPrompt=null;$('install-app').hidden=true}}};for(const id of ['from-currency','to-currency']){for(const c of currencies){const o=node('option',c);o.value=c;$(id).append(o)}}$('from-currency').value='CAD';$('to-currency').value=countryCurrencies[current.countryCode]||'USD';$('city-form').addEventListener('submit',citySearch);$('add-destination').onclick=()=>{$('add-panel').hidden=!$('add-panel').hidden;if(!$('add-panel').hidden)$('city-query').focus()};for(const t of ['explore','plan','tools'])$('tab-'+t).onclick=()=>setTab(t);$('search').oninput=()=>renderPlaces(false);for(const id of ['distance','price','sort'])$(id).onchange=()=>{if(id==='distance'&&$('distance').value!=='all'&&!origin()){$('distance').value='all';$('refresh-status').textContent='Save accommodation coordinates in My Plan or enable GPS before filtering by distance.'}renderPlaces(false)};$('refresh').onclick=()=>refreshPlaces();$('refresh-with-descriptions').onclick=()=>refreshPlaces(true);$('reset-map').onclick=()=>showAll(true);$('near').onclick=nearMe;setupLocation();$('clear-pin').onclick=()=>{if(!canEdit())return;lookupVersion++;locationKey='';plan().pin=null;if(!gps)$('distance').value='all';savePlan();renderPlan();renderPlaces(false);$('plan-status').textContent='Accommodation pin removed.'};for(const [id,k] of [['trip-start','start'],['trip-end','end'],['notes','notes']])$(id).oninput=()=>{plan()[k]=$(id).value;savePlan()};$('add-plan-place').onclick=()=>{const p=placesForCurrent().find(x=>x.name===$('plan-place').value);if(p)addToPlan(p)};$('custom-plan-form').onsubmit=e=>{e.preventDefault();const name=$('custom-plan').value.trim();if(name){plan().items.push({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),name,date:$('plan-date').value,time:$('plan-time').value,desc:'',url:''});$('custom-plan').value='';savePlan();drawPlanItems()}};$('share-plan').onclick=()=>shareText(current.name+' itinerary',itineraryText());$('copy-plan').onclick=copyItinerary;$('download-plan').onclick=downloadItinerary;$('weather-refresh').onclick=weather;$('rate-refresh').onclick=fetchRate;for(const id of ['amount','rate'])$(id).oninput=updateMoney;for(const id of ['from-currency','to-currency'])$(id).onchange=()=>{$('rate').value='';$('rate-status').textContent='';updateMoney()};for(const id of ['bill','tip-percent','split'])$(id).oninput=tip;$('translate').onclick=()=>{const text=$('translate-text').value;window.open('https://translate.google.com/?sl=auto&tl='+encodeURIComponent($('translate-lang').value)+'&text='+encodeURIComponent(text)+'&op=translate','_blank','noopener')};const online=()=>{$('offline-banner').hidden=navigator.onLine};addEventListener('online',online);addEventListener('offline',online);online();initMap();render();renderPlan();renderResources();clock();setInterval(clock,30000);tip();updateMoney();if('serviceWorker'in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offline-status').textContent='Offline app shell ready. Saved places and plans work offline; maps, forecasts, rates and new discovery require internet.'}).catch(()=>{$('offline-status').textContent='Offline app setup not available in this browser.'})}else $('offline-status').textContent='Offline app installation not supported in this browser.';}
let previousDestination;
window.tripPlannerBridge={
  publicMapView:()=>{leafletView();if(map)map.invalidateSize();},
  current:()=>current,
  guideSummary:(name,lat,lng)=>{
    const point=[lat,lng];
    const key=norm(name);
    const [west,south,east,north]=current.bounds;
    if(!key||!goodPoint(point))return '';
    const insideDestination=lng>=west&&lng<=east&&lat>=south&&lat<=north;
    const matches=current.places.filter(p=>p.osm===false&&norm(p.name)===key&&
      (goodPoint(p.point)?dist(p.point,point)<=0.35:insideDestination));
    return matches.length===1?matches[0].desc:'';
  },
  accountView:()=>{
    destinations=isAdmin()?[...builtin,...localCities]:[...builtin];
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
