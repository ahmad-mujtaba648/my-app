// Import the functions you need from the SDKs you need
import { getFirestore } from "firebase/firestore";
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyB4I0vetVC3ad_J32X8YFCBw-BJzXeqNpo",
  authDomain: "myapp-db780.firebaseapp.com",
  projectId: "myapp-db780",
  storageBucket: "myapp-db780.firebasestorage.app",
  messagingSenderId: "359870971664",
  appId: "1:359870971664:web:136e84dbaeb6024a866f95",
  measurementId: "G-WWWSEK3P9X",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
