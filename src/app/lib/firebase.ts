import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAz52yhjJS99h_7H_ev1v_FOupdxc7DcI8",
  authDomain: "sonelgaz-b2428.firebaseapp.com",
  projectId: "sonelgaz-b2428",
  storageBucket: "sonelgaz-b2428.firebasestorage.app",
  messagingSenderId: "1073734253884",
  appId: "1:1073734253884:web:780d90b2b139731136b239",
  measurementId: "G-4SJ9HEFEWN"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
