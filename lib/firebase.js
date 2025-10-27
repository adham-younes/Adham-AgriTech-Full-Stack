// 🔥 Firebase Configuration for Adham AgriTech
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getDatabase } from 'firebase/database';

// Your web app's Firebase configuration
const firebaseConfig = {
  projectId: "adham-agritech-529b0",
  authDomain: "adham-agritech-529b0.firebaseapp.com",
  databaseURL: "https://adham-agritech-529b0-default-rtdb.firebaseio.com",
  storageBucket: "adham-agritech-529b0.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const realtimeDb = getDatabase(app);

export { app, auth, db, storage, realtimeDb };
export default app;
