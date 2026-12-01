// One-off: point the emergency example (mike29) user photo at the site's
// blog photo so /emergency/example matches the emergency card image.
// Run via GitHub Actions with FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY.
import { initializeApp, cert } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

const PHOTO_URL = 'https://hemolog.com/images/michael-schultz.jpg'

const app = initializeApp({
  credential: cert({
    projectId: 'hemolog',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  }),
})

const db = getFirestore(app)
const snap = await db
  .collection('users')
  .where('alertId', '==', 'mike29')
  .limit(1)
  .get()

const doc = snap.docs[0]
if (!doc) {
  console.error('No user with alertId mike29')
  process.exit(1)
}

console.log('Updating user', doc.id)
console.log('old photoUrl:', doc.data().photoUrl)
await doc.ref.update({ photoUrl: PHOTO_URL })
console.log('new photoUrl:', PHOTO_URL)
process.exit(0)
