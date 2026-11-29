// Usage: npm run make-admin -- you@example.com        (grant)
//        npm run make-admin -- you@example.com --revoke
// The person must have registered on the site first. They must sign out and in again to pick up the claim.
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { init } from './_admin.mjs';

const email = process.argv[2];
const revoke = process.argv.includes('--revoke');
if (!email || email.startsWith('--')) { console.error('Usage: npm run make-admin -- <email> [--revoke]'); process.exit(1); }
init();
const user = await getAuth().getUserByEmail(email).catch(() => null);
if (!user) { console.error(`No Firebase user with email ${email}. Register on the site first.`); process.exit(1); }
await getAuth().setCustomUserClaims(user.uid, revoke ? { admin: false } : { admin: true });
await getFirestore().doc(`users/${user.uid}`).set({ role: revoke ? 'customer' : 'admin' }, { merge: true });
console.log(`${revoke ? 'Removed admin from' : 'Granted admin to'} ${email} (${user.uid}). Sign out and back in to refresh the token.`);
