// src/firebase/firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyBjPlHVHyruZbfbLB-vsG_XAigLLd7Ygqs",
  authDomain: "pipmatryx-38c2b.firebaseapp.com",
  databaseURL: "https://pipmatryx-38c2b-default-rtdb.firebaseio.com/",
  projectId: "pipmatryx-38c2b",
  storageBucket: "pipmatryx-38c2b.firebasestorage.app",
  messagingSenderId: "609635666363",
  appId: "1:609635666363:web:6c150b7bbeded5bc5b5c9e"
};

// Initialize Firebase app
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const database = getDatabase(app);

