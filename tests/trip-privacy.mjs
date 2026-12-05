import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-trip-privacy',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') }
});
const account = (uid, verified = true) => env.authenticatedContext(uid, {
  email: uid + '@example.invalid', email_verified: verified
}).firestore();
const owner = account('owner'), guest = account('guest'), stranger = account('stranger');
const trip = db => doc(db, 'trips', 'sample');
const listed = (db, field, value) => getDocs(query(collection(db,'trips'), where(field,'==',value)));
const updated = (db, fields) => updateDoc(trip(db), {...fields, updatedAt:serverTimestamp()});
try {
  await assertSucceeds(setDoc(trip(owner), {
    ownerUid:'owner', memberEmail:'', updatedAt:serverTimestamp(),
    destination:{id:'demo',name:'Demo',region:'',country:'',countryCode:'',timezone:'',center:[0,0],bounds:[0,0,1,1]},
    plan:{start:'',end:'',hotel:'',notes:'Synthetic test only',pin:null,items:[],savedPlaces:[]}
  }));
  await assertSucceeds(getDoc(trip(owner)));
  await assertSucceeds(listed(owner,'ownerUid','owner'));
  await assertFails(getDoc(trip(env.unauthenticatedContext().firestore())));
  await assertFails(getDoc(trip(guest)));
  await assertFails(getDocs(collection(stranger,'trips')));
  await assertSucceeds(updated(owner,{memberEmail:'guest@example.invalid'}));
  await assertSucceeds(getDoc(trip(guest)));
  await assertSucceeds(listed(guest,'memberEmail','guest@example.invalid'));
  await assertFails(getDoc(trip(account('guest',false))));
  await assertFails(getDoc(trip(stranger)));
  await assertSucceeds(updated(guest,{'plan.notes':'Updated synthetic note'}));
  await assertFails(updated(guest,{memberEmail:'stranger@example.invalid'}));
  await assertFails(updated(guest,{ownerUid:'guest'}));
  await assertFails(deleteDoc(trip(guest)));
  await assertSucceeds(updated(owner,{memberEmail:''}));
  await assertFails(getDoc(trip(guest)));
  await assertFails(updated(guest,{'plan.notes':'Revoked'}));
  console.log('All trip access checks passed.');
} finally {
  await env.cleanup();
}
