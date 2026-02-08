import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, TextInput, ActivityIndicator, Alert, StyleSheet, ScrollView } from 'react-native';
import { Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { extractPlateData } from './services/gemini';
import { createPlatePDF } from './services/pdfGenerator';
import * as Sharing from 'expo-sharing';
import { savePlate } from './services/database';
import { exportToExcel } from './utils/exportUtils';
import { uploadImageAsync } from './services/storageService';

export default function ScannerScreen() {
    const [hasPermission, setHasPermission] = useState(null);
    const [image, setImage] = useState(null);
    const [loading, setLoading] = useState(false);
    const [plateData, setPlateData] = useState({
        plate_number: '',
        vehicle_type: '',
        vehicle_color: '',
        confidence: ''
    });

    useEffect(() => {
        (async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
        })();
    }, []);

    const pickImage = async () => {
        let result = await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaType.Images,
            allowsEditing: true, // TODO: Replace with advanced crop later
            quality: 0.5,
            base64: true,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
            processImageWithGemini(result.assets[0].base64);
        }
    };

    const pickImageFromGallery = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaType.Images,
            allowsEditing: true,
            quality: 0.5,
            base64: true,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
            processImageWithGemini(result.assets[0].base64);
        }
    };


    const processImageWithGemini = async (base64) => {
        setLoading(true);
        const data = await extractPlateData(base64);
        setLoading(false);

        if (data) {
            setPlateData({
                plate_number: data.plate_number || '',
                vehicle_type: data.vehicle_type || '',
                vehicle_color: data.vehicle_color || '',
                confidence: data.confidence || 'Low'
            });
        } else {
            Alert.alert("Error", "Could not detect license plate. Please enter manually.");
        }
    };

    const handleSave = async () => {
        if (!plateData.plate_number) return Alert.alert("Missing Plate Number", "Please enter the License Plate Number.");

        try {
            setLoading(true);

            // A. Generate PDF locally
            const pdfPath = await createPlatePDF(image, plateData);

            // B. Upload Image to Firebase Storage
            let imageUrl = null;
            if (image) {
                const filename = `${plateData.plate_number}_${new Date().getTime()}.jpg`;
                imageUrl = await uploadImageAsync(image, `plates/${filename}`);
            }

            // C. Upload Data to Firebase Firestore
            await savePlate(plateData, imageUrl, pdfPath);

            setLoading(false);

            Alert.alert(
                "Success!",
                `Saved ${plateData.plate_number}`,
                [
                    { text: "Share PDF", onPress: () => Sharing.shareAsync(pdfPath) },
                    { text: "Next Scan", style: "cancel", onPress: () => { setImage(null); setPlateData({ plate_number: '', vehicle_type: '', vehicle_color: '', confidence: '' }); } }
                ]
            );

        } catch (e) {
            console.error(e);
            setLoading(false);
            Alert.alert("Error", "Failed to save data.");
        }
    };

    if (hasPermission === false) return (
        <View style={styles.container}>
            <Text>No access to camera</Text>
        </View>
    );

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.title}>LPR Scanner</Text>

            <View style={styles.buttonRow}>
                <TouchableOpacity onPress={pickImage} style={styles.scanBtn}>
                    <Text style={styles.btnText}>📷 Scan Vehicle</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={pickImageFromGallery} style={[styles.scanBtn, { backgroundColor: '#555' }]}>
                    <Text style={styles.btnText}>🖼️ Gallery</Text>
                </TouchableOpacity>
            </View>

            {image && (
                <Image source={{ uri: image }} style={styles.preview} />
            )}

            {loading && <ActivityIndicator size="large" color="#FF4500" style={{ marginVertical: 20 }} />}

            {image && !loading && (
                <View style={styles.form}>
                    <Text style={styles.label}>License Plate:</Text>
                    <TextInput
                        style={[styles.input, { fontSize: 20, fontWeight: 'bold' }]}
                        value={plateData.plate_number}
                        onChangeText={(text) => setPlateData({ ...plateData, plate_number: text })}
                        placeholder="MH12AB1234"
                    />

                    <View style={{ flexDirection: 'row', gap: 10 }}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.label}>Type:</Text>
                            <TextInput
                                style={styles.input}
                                value={plateData.vehicle_type}
                                onChangeText={(text) => setPlateData({ ...plateData, vehicle_type: text })}
                                placeholder="Car/Truck"
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.label}>Color:</Text>
                            <TextInput
                                style={styles.input}
                                value={plateData.vehicle_color}
                                onChangeText={(text) => setPlateData({ ...plateData, vehicle_color: text })}
                                placeholder="White"
                            />
                        </View>
                    </View>

                    <Text style={styles.label}>Confidence: <Text style={{ fontWeight: 'normal' }}>{plateData.confidence}</Text></Text>

                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                        <Text style={styles.btnText}>💾 Save Record</Text>
                    </TouchableOpacity>
                </View>
            )}

            <TouchableOpacity style={styles.exportBtn} onPress={exportToExcel}>
                <Text style={styles.exportBtnText}>📊 Export Data</Text>
            </TouchableOpacity>

        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flexGrow: 1, padding: 20, paddingTop: 60, backgroundColor: '#fcfcfc', alignItems: 'center' },
    title: { fontSize: 28, fontWeight: 'bold', color: '#003366', marginBottom: 20 },
    buttonRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
    scanBtn: { backgroundColor: '#003366', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 25, flexDirection: 'row', alignItems: 'center' },
    preview: { width: '100%', height: 250, borderRadius: 15, marginBottom: 20, borderWidth: 1, borderColor: '#ddd' },
    form: { width: '100%', backgroundColor: '#fff', padding: 20, borderRadius: 15, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    label: { fontWeight: '600', marginBottom: 5, color: '#444' },
    input: { borderWidth: 1, borderColor: '#ccc', backgroundColor: '#f9f9f9', padding: 12, borderRadius: 8, marginBottom: 15, fontSize: 16 },
    saveBtn: { backgroundColor: '#28a745', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
    btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    exportBtn: { marginTop: 30, padding: 10 },
    exportBtnText: { color: '#555', fontSize: 16, textDecorationLine: 'underline' }
});
