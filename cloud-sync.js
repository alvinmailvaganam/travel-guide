import {firebaseConfig,cloudEnabled} from './firebase-config.js';
const $=id=>document.getElementById(id);
const ui=$('cloud-panel');
const B=window.tripPlannerBridge;
const C=window.tripCloud={active:null,admin:false,dirty:false,markDirty,cleanPlace,leaveForDestination};
let sdk,auth,db,user=null,unsub=null,baseVersion=null,remoteChanged=false,saving=false,opening=0;
const text=(id,s)=>{$(id).textContent=s};
const status=s=>text('cloud-status',s);
const clone=x=>JSON.parse(JSON.stringify(x));
const str=(s,n)=>String(s??'').slice(0,n);
const point=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180?[p[0],p[1]]:null;
const tags=new Set(['Food','Street','Vegetarian','GlutenFree','Nightlife','Dive','Clubs','Wildlife','Nature','Culture','Beach','Shopping','Bank','Rental','Transport','Pharmacy','Hospital','Essentials']);
const url=s=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)?u.href.slice(0,1000):''}catch{return ''}};
function cleanPlace(p){return {name:str(p.name,180),desc:str(p.desc,700),tags:(Array.isArray(p.tags)?p.tags:[]).filter(t=>tags.has(t)).slice(0,18),point:point(p.point),source:url(p.source),website:url(p.website),hours:str(p.hours,150),price:['budget','moderate','expensive'].includes(p.price)?p.price:'unknown',photo:str(p.photo,300),osm:!!p.osm}}
function cleanPlan(p,saved=p.savedPlaces||[]){return {start:str(p.start,20),end:str(p.end,20),hotel:str(p.hotel,1000),notes:str(p.notes,12000),pin:point(p.pin),items:(Array.isArray(p.items)?p.items:[]).slice(0,200).map(i=>({id:str(i.id,100),name:str(i.name,200),desc:str(i.desc,700),date:str(i.date,20),time:str(i.time,20),url:url(i.url)})),savedPlaces:(Array.isArray(saved)?saved:[]).slice(0,150).map(cleanPlace)}}
function cleanDestination(d){return {id:str(d.id,100),name:str(d.name,180),region:str(d.region,250),country:str(d.country,100),countryCode:str(d.countryCode,8),timezone:str(d.timezone,100),center:point(d.center),bounds:d.bounds.slice(0,4)}}
const version=d=>d.updatedAt?d.updatedAt.seconds+':'+d.updatedAt.nanoseconds:null;
function markDirty(){if(!C.active||(!C.admin&&C.active.role!=='editor'))return false;C.dirty=true;renderState();return true}
const guestRef=(id,email)=>sdk.doc(db,'trips',id,'guests',email);
const inboxRef=(id,email)=>sdk.doc(db,'mailboxes',email,'invitations',id);
let authEpoch=0, stopGuestWatch=null, initPromise;

function renderState(){
 const a=C.active, owner=!!a&&C.admin&&a.ownerUid===user?.uid;
 const editable=a?owner||a.role==='editor':C.admin;
 const grid=document.querySelector('#plan-view .plan-grid');
 grid.hidden=!a&&!C.admin;
 grid.inert=!editable||saving;
 $('plan-lock').hidden=!grid.hidden;
 $('cloud-create').hidden=!C.admin;
 $('local-plan-help').hidden=!C.admin||!!a;
 $('cloud-active').hidden=!a;
 $('cloud-owner-controls').hidden=!owner;
 $('cloud-save').disabled=!editable||!a||!C.dirty||remoteChanged||saving;
 $('cloud-bar-save').disabled=$('cloud-save').disabled;
 $('cloud-reload').disabled=saving;
 $('cloud-close').disabled=saving;
 $('cloud-bar').hidden=!a;
 text('cloud-bar-state',remoteChanged?'Reload to see newer changes.':C.dirty?'Unsaved trip changes':editable?'Trip synced':'View only');
 text('cloud-trip-name',a?.destination.name||'');
 text('cloud-sharing-info',!a?'':owner?'You control who can view or edit this trip.':editable?'You can edit this trip.':'You can view this trip.');
}
async function authChanged(u){
 const epoch=++authEpoch;
 C.admin=false;
 user=null;
 closeTrip(true);B.accountView();
 $('plan-date').value=''; $('plan-time').value=''; $('custom-plan').value='';
 $('share-private').checked=false;
 $('cloud-list').replaceChildren();
 $('cloud-auth').hidden=!!u&&u.emailVerified&&!incomingLink;
 $('cloud-signed-in').hidden=!u||!u.emailVerified;
 text('cloud-account','');
 B.refresh();
 if(!u||!u.emailVerified){status(incomingLink?'Enter the same email address that received this link.':'Sign in to open your trips.');return}
 try{
   const token=await u.getIdTokenResult();
   let administrator=false;
   if(token.signInProvider==='google.com'){
     try{administrator=(await sdk.getDocFromServer(sdk.doc(db,'settings','tripAdmin'))).exists()}
     catch(e){if(e.code!=='permission-denied')throw e}
   }
   if(epoch!==authEpoch)return;
   user=u; C.admin=administrator;B.accountView();
   text('cloud-account',u.email+(administrator?' · Administrator':''));
   status(administrator?'You can create plans and manage guests.':'Open a trip you have been invited to.');
   renderState();B.refresh();await listTrips();
 }catch(e){if(epoch===authEpoch)report(e)}
}
async function listTrips(){
 if(!user)return;
 const epoch=authEpoch,el=$('cloud-list');
 try{
   let docs;
   if(C.admin){
     docs=(await sdk.getDocsFromServer(sdk.query(sdk.collection(db,'trips'),sdk.where('ownerUid','==',user.uid)))).docs;
   }else{
     const inbox=await sdk.getDocsFromServer(sdk.collection(db,'mailboxes',user.email.toLowerCase(),'invitations'));
     docs=(await Promise.all(inbox.docs.map(async item=>{
       try{return await sdk.getDocFromServer(sdk.doc(db,'trips',item.id))}
       catch(e){if(e.code!=='permission-denied')throw e;return null}
     }))).filter(d=>d?.exists());
   }
   if(epoch!==authEpoch)return;
   el.replaceChildren();
   for(const d of docs){
     const button=document.createElement('button');button.type='button';button.textContent=d.data().destination.name;
     button.onclick=()=>openTrip(d.id);el.append(button);
   }
   if(!docs.length)el.textContent=C.admin?'No cloud trips yet.':'No trips have been shared with this email.';
 }catch(e){if(epoch===authEpoch)report(e)}
}
async function copyInvite(email,role){
 const site=new URL('./',location.href).href;
 const trip=C.active?.destination?.name||'our trip';
 const access=role==='editor'?'editing':'view-only';
 const target=email?` with ${email}`:' with your invited email';
 const message=`You're invited to the ${trip} trip (${access} access).\n\n1. Open ${site}\n2. Go to My Plan -> Account & Sharing\n3. Sign in${target} using "Sign In with Any Email Address" (or Google).`;
 try{await navigator.clipboard.writeText(message);status(email?`Invite message copied for ${email}.`:'Invite message copied.')}
 catch{window.prompt('Copy this invite message:',message)}
}
async function changeGuest(id,email,role){
 if(!C.admin||C.active?.id!==id)return;
 if(!email||email.includes('/')||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){status('Enter a valid email address.');return}
 if(!confirm(role?'Give '+email+' '+(role==='viewer'?'view-only':'editing')+' access to this entire trip?':'Remove trip access for '+email+'?'))return;
 try{
   const batch=sdk.writeBatch(db);
   if(role){batch.set(guestRef(id,email),{role});batch.set(inboxRef(id,email),{invited:true})}
   else{batch.delete(guestRef(id,email));batch.delete(inboxRef(id,email))}
   await batch.commit();
   if(C.active?.id===id){$('cloud-invite-email').value='';$('guest-role').value='viewer';status(role?'Access saved. Use Copy Invite to share instructions with the traveller.':'Guest access removed.')}
 }catch(e){report(e)}
}
function watchAccess(a){
 const email=user.email.toLowerCase();
 const onError=e=>{if(C.active!==a)return;closeTrip(true);report(e);listTrips()};
 if(C.admin){
   stopGuestWatch=sdk.onSnapshot(sdk.collection(db,'trips',a.id,'guests'),snap=>{
     if(C.active!==a)return;
     const root=$('guest-list');root.replaceChildren();
     if(snap.empty)root.textContent='Only you have access.';
     for(const entry of snap.docs){
       const row=document.createElement('div');
       row.className='guest-row';
       const label=document.createElement('span');
       label.className='guest-label';
       label.textContent=entry.id+' · '+(entry.data().role==='editor'?'Can edit':'View only');
       const actions=document.createElement('div');
       actions.className='row guest-actions';
       const copy=document.createElement('button');copy.type='button';copy.textContent='Copy Invite';copy.onclick=()=>copyInvite(entry.id,entry.data().role);
       const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.onclick=()=>changeGuest(a.id,entry.id,null);
       const toggle=document.createElement('button');toggle.type='button';const next=entry.data().role==='editor'?'viewer':'editor';toggle.textContent=next==='editor'?'Allow Edits':'Make View Only';
       toggle.onclick=()=>changeGuest(a.id,entry.id,next);
       actions.append(copy,toggle,remove);
       row.append(label,actions);root.append(row);
     }
   },onError);
 }else{
   stopGuestWatch=sdk.onSnapshot(guestRef(a.id,email),{includeMetadataChanges:true},snap=>{
     if(C.active!==a||snap.metadata.fromCache)return;
     if(!snap.exists()){closeTrip(true);status('Your access has been removed.');listTrips();return}
     const role=snap.data().role;
     if(role===a.role)return;
     if(role==='viewer'&&C.dirty){closeTrip(true);openTrip(a.id);return}
     a.role=role;renderState();B.refresh();
   },onError);
 }
}
function closeTrip(force=false){if(saving&&!force){status('Finish saving before closing the shared trip.');return false}if(C.dirty&&!force&&!confirm('Discard unsaved shared-trip changes? Your local plan is unchanged.'))return false;opening++;if(stopGuestWatch)stopGuestWatch();stopGuestWatch=null;$('guest-list').replaceChildren();$('cloud-invite-email').value='';$('guest-role').value='viewer';if(unsub)unsub();unsub=null;const hadTrip=!!C.active;C.active=null;C.dirty=false;remoteChanged=false;baseVersion=null;if(hadTrip)B.closeShared?.();renderState();B.refresh();return true}
function leaveForDestination(id){return !C.active||C.active.destination.id===id||closeTrip()}
function openPanel(){ui.hidden=false;B.openPlan();ui.scrollIntoView({behavior:'smooth',block:'start'})}

$('cloud-close').onclick=()=>{if(closeTrip())status('Returned to your device-only plan.')};
$('cloud-bar-open').onclick=openPanel;
function report(e){const code=e?.code||'';const message=code.includes('unauthorized-domain')?'This website domain must be authorized in Firebase Authentication.':code.includes('operation-not-allowed')?'Google sign-in must be enabled in Firebase.':code.includes('permission-denied')?'Access denied. Check the published Firestore security rules and invitation email.':code.includes('popup-closed')?'Sign-in was cancelled.':code.includes('popup-blocked')?'Allow pop-ups for this website and try again.':e.message||'Cloud operation failed.';status(message)}
function initialize(){
 if(!initPromise)initPromise=startFirebase().catch(e=>{initPromise=null;throw e});
 return initPromise;
}
async function startFirebase(){
 const root='https://www.gstatic.com/firebasejs/13.4.0/';
 const [appLib,authLib,dbLib,functionsLib]=await Promise.all([import(root+'firebase-app.js'),import(root+'firebase-auth.js'),import(root+'firebase-firestore.js'),import(root+'firebase-functions.js')]);
 sdk={...appLib,...authLib,...dbLib,...functionsLib};const app=sdk.initializeApp(firebaseConfig);auth=sdk.getAuth(app);db=sdk.getFirestore(app);
 C.readDestinations=async()=>{
   const snapshot=await sdk.getDocs(sdk.collection(db,'publishedDestinations'));
   return snapshot.docs.map(d=>d.data());
 };
 C.readCatalogue=async id=>{
   const snapshot=await sdk.getDoc(sdk.doc(db,'publishedCatalogues',id));
   const data=snapshot.data();
   const updatedAt=data?.updatedAt?.toMillis?.()??null;
   return {
     places:Array.isArray(data?.places)?data.places:[],
     overrides:data?.overrides&&typeof data.overrides==='object'?data.overrides:{},
     hidden:Array.isArray(data?.hidden)?data.hidden:[],
     updatedAt:Number.isFinite(updatedAt)?updatedAt:null
   };
 };
 C.mapsRequest=async data=>{
   const reply=await sdk.httpsCallable(sdk.getFunctions(app,'northamerica-northeast1'),'tripMaps')(data);
   return reply.data;
 };
 await sdk.setPersistence(auth,sdk.browserLocalPersistence);
 if(sdk.isSignInWithEmailLink(auth,location.href)){
   incomingLink=location.href;
   const clean=new URL(location.href);
   for(const key of ['oobCode','apiKey','mode','lang','continueUrl','tenantId'])clean.searchParams.delete(key);
   history.replaceState(null,'',clean.pathname+clean.search+clean.hash);
   B.openPlan();
   $('email-form').closest('details').open=true;
   $('email-submit').textContent='Finish Signing In';
 }
 sdk.onAuthStateChanged(auth,authChanged);
 await B.loadPublicDestinations?.();
 B.loadCatalogueDates();
}
async function openTrip(id){if(!user||!closeTrip())return;const token=++opening,uid=user.uid;try{const ref=sdk.doc(db,'trips',id),snap=await sdk.getDocFromServer(ref);if(token!==opening||user?.uid!==uid)return;if(!snap.exists())throw Error('Trip not found.');const d=snap.data();
 const role=C.admin?'owner':(await sdk.getDocFromServer(guestRef(id,user.email.toLowerCase()))).data()?.role;
 if(token!==opening||user?.uid!==uid)return;
 if(!['owner','viewer','editor'].includes(role))throw Error('Trip access is unavailable.');
 B.openDestination(d.destination);C.active={id,role,ownerUid:d.ownerUid,memberEmail:d.memberEmail,destination:d.destination,plan:cleanPlan(d.plan)};baseVersion=version(d);C.dirty=false;remoteChanged=false;B.refresh();renderState();watchAccess(C.active);status(role==='viewer'?'Trip opened with view-only access.':'Trip opened for editing.');unsub=sdk.onSnapshot(ref,{includeMetadataChanges:true},s=>{if(token!==opening||C.active?.id!==id||s.metadata.hasPendingWrites||s.metadata.fromCache)return;if(!s.exists()){closeTrip(true);status('This shared trip is no longer available.');return}const data=s.data(),v=version(data);if(v===baseVersion||saving)return;if(C.dirty){remoteChanged=true;renderState();status('Another device changed this trip. Reload the cloud version or close and discard your unsaved changes.');return}C.active.plan=cleanPlan(data.plan);C.active.memberEmail=data.memberEmail;baseVersion=v;B.refresh();renderState();status('Received changes from the shared trip.')},e=>{if(token!==opening)return;closeTrip(true);report(e)})}catch(e){report(e)}}
async function createTrip(){if(!C.admin||!user||saving)return;if(C.active&&!closeTrip())return;const d=cleanDestination(B.current());if(!d.center||d.bounds.length!==4){status('Choose a valid destination.');return}if(!confirm('Create a private cloud copy of your current local plan and saved places? Nothing is shared until you invite someone.'))return;try{const p=cleanPlan(B.localPlan(),B.localSaved());const ref=await sdk.addDoc(sdk.collection(db,'trips'),{ownerUid:user.uid,memberEmail:'',destination:d,plan:p,updatedAt:sdk.serverTimestamp()});await listTrips();await openTrip(ref.id)}catch(e){report(e)}}
async function updateTrip(patch){if(!C.active||(!C.admin&&C.active.role!=='editor')||saving||remoteChanged||!user)return;saving=true;renderState();const a=C.active,ref=sdk.doc(db,'trips',a.id),prior=baseVersion;try{await sdk.runTransaction(db,async tx=>{const snap=await tx.get(ref);if(!snap.exists()||version(snap.data())!==prior)throw Error('Trip changed on another device. Reload before saving.');tx.update(ref,{...patch,updatedAt:sdk.serverTimestamp()})});const snap=await sdk.getDocFromServer(ref);if(!snap.exists())throw Error('Trip no longer exists.');if(C.active!==a)return;const latest=snap.data();a.plan=cleanPlan(latest.plan);a.memberEmail=latest.memberEmail;baseVersion=version(latest);C.dirty=false;remoteChanged=false;B.refresh();status('Saved and synchronized.');await listTrips()}catch(e){if(String(e.message).includes('another device'))remoteChanged=true;report(e)}finally{saving=false;renderState()}}
async function saveTrip(){if(!C.active||!C.dirty)return;const p=C.active.plan;if(p.items.length>200||p.savedPlaces.length>150||p.hotel.length>1000||p.notes.length>12000){status('Shared trip limit: 200 activities, 150 saved places, 1,000 accommodation characters and 12,000 note characters.');return}await updateTrip({plan:cleanPlan(p)})}
$('cloud-save').onclick=saveTrip;$('cloud-bar-save').onclick=saveTrip;
$('cloud-reload').onclick=()=>{if(C.active)openTrip(C.active.id)};
$('cloud-create').onclick=createTrip;$('cloud-list-refresh').onclick=listTrips;
$('cloud-invite').onclick=()=>{
 if(C.active)changeGuest(C.active.id,$('cloud-invite-email').value.trim().toLowerCase(),$('guest-role').value);
};
$('cloud-copy-invite').onclick=()=>{
 if(C.active)copyInvite($('cloud-invite-email').value.trim().toLowerCase(),$('guest-role').value);
};
$('cloud-delete').onclick=async()=>{
 if(!C.admin||!C.active||saving||!confirm('Permanently delete this cloud trip and remove every guest?'))return;
 const id=C.active.id;
 try{
   const guests=await sdk.getDocsFromServer(sdk.collection(db,'trips',id,'guests'));
   let batch=sdk.writeBatch(db),count=0;
   for(const g of guests.docs){
     batch.delete(g.ref);batch.delete(inboxRef(id,g.id));
     if(++count%200===0){await batch.commit();batch=sdk.writeBatch(db)}
   }
   batch.delete(sdk.doc(db,'trips',id));await batch.commit();closeTrip(true);await listTrips();
 }catch(e){report(e)}
};
let incomingLink=null;
const emailInput=$('guest-email'),emailSubmit=$('email-submit');
$('email-form').onsubmit=async event=>{
 event.preventDefault();
 if(!emailInput.reportValidity()||emailSubmit.disabled)return;
 emailSubmit.disabled=true;
 const email=emailInput.value.trim();
 try{
   await initialize();
   if(incomingLink){
     const result=await sdk.signInWithEmailLink(auth,email,incomingLink);
     incomingLink=null;
     emailSubmit.textContent='Email Me a Sign-In Link';
     emailInput.value='';
     await authChanged(result.user);
   }else{
     const invite=await C.mapsRequest({action:'checkInvite',email});
     if(!invite?.invited){
       status('No invitation was found for that email address.');
       return;
     }
     const url=new URL('./',location.href).href;
     await sdk.sendSignInLinkToEmail(auth,email,{url,handleCodeInApp:true});
     status('Check your inbox for the sign-in link. Use the same email address when you open it.');
   }
 }catch(e){
   if(e.code==='auth/expired-action-code'||e.code==='auth/invalid-action-code'){
     incomingLink=null;emailSubmit.textContent='Email Me a Sign-In Link';
     status('This link could not be used. Check the address or request a fresh link.');
   }else if(e.code==='auth/quota-exceeded'||e.code==='auth/too-many-requests'){
     status('Firebase has temporarily limited sign-in emails. Try again later.');
   }else report(e);
 }finally{emailSubmit.disabled=false}
};
$('cloud-login').onclick=async()=>{if(!cloudEnabled){status('Cloud setup is not activated yet. Your local plans are unaffected.');return}try{await initialize();await sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider())}catch(e){report(e)}};
$('cloud-signout').onclick=async()=>{if(!closeTrip())return;try{await sdk.signOut(auth)}catch(e){report(e)}};
window.addEventListener('beforeunload',e=>{if(C.dirty){e.preventDefault();e.returnValue=''}});
if(cloudEnabled){initialize().then(()=>{$('cloud-login').disabled=false}).catch(report)}else{status('Cloud setup pending. Google sign-in and the private database will be activated after Firebase security rules are published.');$('cloud-login').disabled=true}
renderState();
