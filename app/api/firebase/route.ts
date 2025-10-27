// 🔥 Firebase API Routes for Adham AgriTech
import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getDatabase, ref as dbRef, push, onValue } from 'firebase/database';
import { app } from '@/lib/firebase';

const db = getFirestore(app);
const storage = getStorage(app);
const realtimeDb = getDatabase(app);

// 📊 Store farm data in Firestore
export async function POST(request: NextRequest) {
  try {
    const { farmId, cropData, weatherData, timestamp } = await request.json();
    
    // Add to Firestore
    const docRef = await addDoc(collection(db, 'farms'), {
      farmId,
      cropData,
      weatherData,
      timestamp: new Date().toISOString(),
      processed: false
    });
    
    // Add to Realtime Database for live updates
    await push(dbRef(realtimeDb, 'live-farms/' + farmId), {
      cropData,
      weatherData,
      timestamp: new Date().toISOString()
    });
    
    return NextResponse.json({ 
      success: true, 
      id: docRef.id,
      message: 'Farm data stored successfully'
    });
  } catch (error) {
    console.error('Firebase Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}

// 📸 Upload farm images to Firebase Storage
export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File;
    const farmId = formData.get('farmId') as string;
    
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }
    
    const storageRef = ref(storage, `farm-images/${farmId}/${Date.now()}-${file.name}`);
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    await uploadBytes(storageRef, buffer);
    const downloadURL = await getDownloadURL(storageRef);
    
    return NextResponse.json({ 
      success: true, 
      url: downloadURL,
      message: 'Image uploaded successfully'
    });
  } catch (error) {
    console.error('Storage Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}

// 📊 Get farm data
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const farmId = searchParams.get('farmId');
    
    if (farmId) {
      const q = query(collection(db, 'farms'), where('farmId', '==', farmId));
      const querySnapshot = await getDocs(q);
      const farms = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      return NextResponse.json({ success: true, farms });
    } else {
      const querySnapshot = await getDocs(collection(db, 'farms'));
      const farms = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      return NextResponse.json({ success: true, farms });
    }
  } catch (error) {
    console.error('Firebase Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}
