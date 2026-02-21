import * as admin from "firebase-admin";

if (!admin.apps.length) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;

  if (projectId && clientEmail && privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      storageBucket,
    });
  } else {
    admin.initializeApp();
  }
}

export const db = admin.firestore();
export const storage = admin.storage();

export const BOOKINGS_COLLECTION = "bookings";
export const DEFAULT_BUCKET = process.env.FIREBASE_STORAGE_BUCKET || admin.app().options.storageBucket || "";
export const SHOULD_PERSIST_ICS = process.env.PERSIST_ICS === "true";
