import XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export const exportToExcel = async () => {
    try {
        // 1. Fetch data from Firebase
        const querySnapshot = await getDocs(collection(db, "license_plates"));
        const data = querySnapshot.docs.map(doc => doc.data());

        if (data.length === 0) {
            alert("No data to export!");
            return;
        }

        // 2. Create Worksheet
        const sheetData = data.map(item => ({
            "Plate Number": item.plate_number,
            "Type": item.vehicle_type,
            "Color": item.vehicle_color,
            "Date": item.timestamp?.toDate ? item.timestamp.toDate().toLocaleString() : '',
            "Status": item.status,
            "Confidence": item.confidence,
            "Image Link": item.image_url || "Local Only"
        }));

        const ws = XLSX.utils.json_to_sheet(sheetData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Plates");

        // 3. Write File
        const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
        const uri = FileSystem.documentDirectory + 'LPR_Report.xlsx';

        await FileSystem.writeAsStringAsync(uri, wbout, {
            encoding: FileSystem.EncodingType.Base64
        });

        // 4. Share
        await Sharing.shareAsync(uri, {
            mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            dialogTitle: 'Export GoGoX Data'
        });
    } catch (error) {
        console.error("Export Error:", error);
        alert("Failed to export data.");
    }
};
