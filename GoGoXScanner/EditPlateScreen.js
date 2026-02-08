import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { updatePlate } from './services/database';
import { createPlatePDF } from './services/pdfGenerator';
import { rotateLeft, rotateRight, flipHorizontal } from './services/imageUtils';

export default function EditPlateScreen({ route, navigation }) {
    const { item } = route.params;
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState({ ...item });
    const [imageUri, setImageUri] = useState(data.image_url || null); // Assuming image_url is stored or fetched

    // Note: For now, we don't have image_url in Firestore items from ScannerScreen, unless added.
    // ScannerScreen adds: plate_number, vehicle_type, vehicle_color, timestamp, status, pdf_path.
    // It does NOT add image_url (upload to Storage). 
    // TODO: Add image upload to ScannerScreen.

    const handleSave = async () => {
        try {
            setLoading(true);
            await updatePlate(item.id, {
                plate_number: data.plate_number,
                vehicle_type: data.vehicle_type,
                vehicle_color: data.vehicle_color
            });
            setLoading(false);
            Alert.alert("Success", "Record updated.", [{ text: "OK", onPress: () => navigation.goBack() }]);
        } catch (error) {
            console.error(error);
            setLoading(false);
            Alert.alert("Error", "Failed to update record.");
        }
    };

    const handleRotate = async (direction) => {
        if (!imageUri) return;
        setLoading(true);
        const result = direction === 'left' ? await rotateLeft(imageUri) : await rotateRight(imageUri);
        if (result) {
            setImageUri(result.uri);
        }
        setLoading(false);
    };

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.title}>Edit Record</Text>

            {/* Placeholder for Image Editing Functionality - requires Image URI */}
            {imageUri ? (
                <View style={styles.imageContainer}>
                    <Image source={{ uri: imageUri }} style={styles.preview} />
                    <View style={styles.editControls}>
                        <TouchableOpacity onPress={() => handleRotate('left')} style={styles.controlBtn}><Text>↺</Text></TouchableOpacity>
                        <TouchableOpacity onPress={() => handleRotate('right')} style={styles.controlBtn}><Text>↻</Text></TouchableOpacity>
                    </View>
                </View>
            ) : (
                <View style={styles.placeholder}><Text>No Image Available</Text></View>
            )}

            <View style={styles.form}>
                <Text style={styles.label}>Plate Number</Text>
                <TextInput
                    style={styles.input}
                    value={data.plate_number}
                    onChangeText={(text) => setData({ ...data, plate_number: text })}
                />

                <Text style={styles.label}>Vehicle Type</Text>
                <TextInput
                    style={styles.input}
                    value={data.vehicle_type}
                    onChangeText={(text) => setData({ ...data, vehicle_type: text })}
                />

                <Text style={styles.label}>Vehicle Color</Text>
                <TextInput
                    style={styles.input}
                    value={data.vehicle_color}
                    onChangeText={(text) => setData({ ...data, vehicle_color: text })}
                />

                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                    {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save Changes</Text>}
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flexGrow: 1, padding: 20, backgroundColor: '#fcfcfc' },
    title: { fontSize: 24, fontWeight: 'bold', color: '#003366', marginBottom: 20, textAlign: 'center' },
    imageContainer: { alignItems: 'center', marginBottom: 20 },
    preview: { width: '100%', height: 200, borderRadius: 10, resizeMode: 'contain', backgroundColor: '#eee' },
    editControls: { flexDirection: 'row', gap: 20, marginTop: 10 },
    controlBtn: { padding: 10, backgroundColor: '#ddd', borderRadius: 5, minWidth: 40, alignItems: 'center' },
    placeholder: { height: 100, backgroundColor: '#eee', justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderRadius: 10 },
    form: { backgroundColor: '#fff', padding: 20, borderRadius: 10, elevation: 2 },
    label: { fontWeight: '600', marginBottom: 5, color: '#555' },
    input: { borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 5, marginBottom: 15 },
    saveBtn: { backgroundColor: '#003366', padding: 15, borderRadius: 5, alignItems: 'center' },
    btnText: { color: '#fff', fontWeight: 'bold' }
});
