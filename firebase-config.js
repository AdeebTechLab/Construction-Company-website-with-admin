
/* =========================================
   APEX CONSTRUCTION - FIREBASE CONFIG
========================================= */

const firebaseConfig = {
    apiKey: "AIzaSyC5qaV0wlhdgKJzahqWVtBpnPZy34LngYs",
    authDomain: "apex-construction-b0e1b.firebaseapp.com",
    projectId: "apex-construction-b0e1b",
    storageBucket: "apex-construction-b0e1b.firebasestorage.app",
    messagingSenderId: "16136515300",
    appId: "1:16136515300:web:a3164c867f0c5f801186f1",
    measurementId: "G-9LX1NK348V"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firestore
const db = firebase.firestore();

console.log("APEX Firebase Connected Successfully!");
