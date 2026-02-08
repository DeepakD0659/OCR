import { db } from '../firebaseConfig';
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc } from 'firebase/firestore';

// 1. Create (Save a new scanned plate)
export const savePlate = async (plateData, imageUrl = null, pdfPath = null) => {
    try {
        const docRef = await addDoc(collection(db, "license_plates"), {
            plate_number: plateData.plate_number,
            normalized_plate: plateData.plate_number.replace(/\s/g, '').toUpperCase(),
            vehicle_type: plateData.vehicle_type || '',
            vehicle_color: plateData.vehicle_color || '',
            confidence: plateData.confidence || '',
            timestamp: new Date(),
            status: "Verified",
            image_url: imageUrl,
            pdf_path: pdfPath
        });
        console.log("Document saved with ID: ", docRef.id);
        return docRef.id;
    } catch (error) {
        console.error("Error adding document: ", error);
        throw error;
    }
};

// 2. Read (Fetch all saved plates)
export const fetchPlates = async () => {
    try {
        const querySnapshot = await getDocs(collection(db, "license_plates"));
        const platesList = [];

        querySnapshot.forEach((doc) => {
            platesList.push({ id: doc.id, ...doc.data() });
        });

        console.log("Fetched Plates:", platesList);
        return platesList;
    } catch (error) {
        console.error("Error fetching documents: ", error);
        throw error;
    }
};

// 3. Update (Edit an existing plate)
export const updatePlate = async (documentId, updatedData) => {
    try {
        const plateRef = doc(db, "license_plates", documentId);

        // Ensure we update normalized_plate if plate_number changes
        if (updatedData.plate_number && !updatedData.normalized_plate) {
            updatedData.normalized_plate = updatedData.plate_number.replace(/\s/g, '').toUpperCase();
        }

        await updateDoc(plateRef, updatedData);
        console.log("Plate updated successfully!");
    } catch (error) {
        console.error("Error updating document: ", error);
        throw error;
    }
};

// 4. Delete (Remove a scanned plate)
export const deletePlate = async (documentId) => {
    try {
        const plateRef = doc(db, "license_plates", documentId);
        await deleteDoc(plateRef);
        console.log("Plate deleted successfully!");
    } catch (error) {
        console.error("Error deleting document: ", error);
        throw error;
    }
};
