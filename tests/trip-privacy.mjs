import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds as yes, assertFails as no } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp, writeBatch } from 'firebase/firestore';
const env = await initializeTestEnvironment({ projectId:'demo-trip-privacy', firestore:{rules:readFileSync('firestore.rules','utf8')} });
const mail = id => id+'@example.invalid';
function account(uid,email,provider,verified=true) {
  return env.authenticatedContext(uid,{email,email_verified:verified,firebase:{sign_in_provider:provider}}).firestore();
}
const owner=account('owner',mail('owner'),'google.com'), viewer=account('reader',mail('reader'),'password');
const editor=account('writer',mail('writer'),'password'), outsider=account('other',mail('other'),'google.com');
const fake=account('also-owner',mail('owner'),'password'), unverified=account('reader2',mail('reader'),'password',false);
const trip=db=>doc(db,'trips','abc');
const admin=db=>doc(db,'settings','tripAdmin');
const guest=(db,email)=>doc(trip(db),'guests',email);
const inbox=(db,email)=>doc(db,'mailboxes',email,'invitations','abc');
const patch=db=>updateDoc(trip(db),{'plan.notes':'test',updatedAt:serverTimestamp()});
const plan={start:'',end:'',hotel:'',notes:'',pin:null,items:[],savedPlaces:[]};
const data=uid=>({ownerUid:uid,memberEmail:'',updatedAt:serverTimestamp(),plan,destination:{id:'demo',name:'demo',region:'',country:'',countryCode:'',timezone:'',center:[0,0],bounds:[0,0,1,1]}});
try{
 await env.withSecurityRulesDisabled(ctx=>setDoc(admin(ctx.firestore()),{email:mail('owner')}));
 await yes(getDoc(admin(owner))); await no(getDoc(admin(fake))); await no(getDoc(admin(outsider)));
 await no(setDoc(admin(outsider),{email:mail('other')}));
 await no(setDoc(trip(fake),data('also-owner'))); await no(setDoc(trip(outsider),data('other')));
 await yes(setDoc(trip(owner),data('owner'))); await yes(getDocs(query(collection(owner,'trips'),where('ownerUid','==','owner'))));
 for(const [email,role] of [[mail('reader'),'viewer'],[mail('writer'),'editor']]){
   const b=writeBatch(owner); b.set(guest(owner,email),{role}); b.set(inbox(owner,email),{invited:true}); await yes(b.commit());
 }
 await yes(getDocs(collection(viewer,'mailboxes',mail('reader'),'invitations')));
 await no(getDocs(collection(viewer,'mailboxes',mail('writer'),'invitations')));
 await no(getDocs(collection(trip(viewer),'guests')));
 await no(getDocs(collection(viewer,'trips'))); await no(getDoc(trip(env.unauthenticatedContext().firestore())));
 await no(getDoc(trip(outsider))); await no(getDoc(trip(unverified))); await yes(getDoc(trip(viewer)));
 await no(patch(viewer)); await yes(patch(editor)); await no(setDoc(guest(editor,mail('other')),{role:'editor'}));
 await no(setDoc(guest(viewer,mail('reader')),{role:'editor'})); await no(deleteDoc(trip(editor)));
 await no(updateDoc(trip(editor),{ownerUid:'writer',updatedAt:serverTimestamp()}));
 await yes(setDoc(guest(owner,mail('writer')),{role:'viewer'})); await no(patch(editor));
 await yes(deleteDoc(guest(owner,mail('reader')))); await no(getDoc(trip(viewer))); await yes(getDoc(trip(editor)));
 console.log('Admin provider, two guest emails, verification, isolation, role changes and revocation passed.');
} finally {await env.cleanup();}
