import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyC_ap-zJb15dfOdg8ThaeXErM33cYdNqmQ",
  authDomain: "vatica-nursery-2026.firebaseapp.com",
  projectId: "vatica-nursery-2026",
  storageBucket: "vatica-nursery-2026.firebasestorage.app",
  messagingSenderId: "297498889479",
  appId: "1:297498889479:web:9d7bc3ae5dc742436c89a2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Initialize Cloud Storage and get a reference to the service
export const storage = getStorage(app);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);
