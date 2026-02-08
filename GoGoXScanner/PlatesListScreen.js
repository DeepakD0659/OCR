import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, Alert, Image } from 'react-native';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { deletePlate } from './services/database';
import { db } from './firebaseConfig';
import * as Sharing from 'expo-sharing';

export default function PlatesListScreen({ navigation }) {
    const [plates, setPlates] = useState([]);
    const [search, setSearch] = useState('');
    const [filteredPlates, setFilteredPlates] = useState([]);

    useEffect(() => {
        const q = query(collection(db, "license_plates"), orderBy("timestamp", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const platesData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setPlates(platesData);
            setFilteredPlates(platesData);
        });

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (search) {
            const lowerSearch = search.toLowerCase();
            const filtered = plates.filter(p =>
                p.plate_number.toLowerCase().includes(lowerSearch) ||
                (p.vehicle_type && p.vehicle_type.toLowerCase().includes(lowerSearch))
            );
            setFilteredPlates(filtered);
        } else {
            setFilteredPlates(plates);
        }
    }, [search, plates]);

    const handleDelete = async (id) => {
        Alert.alert(
            "Delete Record",
            "Are you sure you want to delete this plate?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deletePlate(id);
                        } catch (e) {
                            console.error(e);
                            Alert.alert("Error", "Failed to delete record.");
                        }
                    }
                }
            ]
        );
    };

    const handleShare = async (pdfPath) => {
        if (pdfPath) {
            await Sharing.shareAsync(pdfPath);
        } else {
            Alert.alert("Error", "PDF not found for this record.");
        }
    };

    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.plateNumber}>{item.plate_number}</Text>
                <Text style={styles.date}>{new Date(item.timestamp.toDate()).toLocaleDateString()}</Text>
            </View>

            <View style={styles.cardBody}>
                <Text style={styles.info}>Type: {item.vehicle_type || 'N/A'}</Text>
                <Text style={styles.info}>Color: {item.vehicle_color || 'N/A'}</Text>
                <Text style={styles.info}>Conf: {item.confidence || '-'}</Text>
            </View>

            <View style={styles.cardActions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('EditPlate', { item })}>
                    <Text style={styles.actionText}>✏️ Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleShare(item.pdf_path)}>
                    <Text style={styles.actionText}>📄 PDF</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => handleDelete(item.id)}>
                    <Text style={[styles.actionText, { color: '#d9534f' }]}>🗑️ Delete</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.title}>History</Text>
            <TextInput
                style={styles.search}
                placeholder="🔍 Search Plate Number..."
                value={search}
                onChangeText={setSearch}
            />
            <FlatList
                data={filteredPlates}
                keyExtractor={item => item.id}
                renderItem={renderItem}
                contentContainerStyle={{ paddingBottom: 20 }}
                ListEmptyComponent={<Text style={styles.empty}>No records found.</Text>}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, paddingTop: 60, backgroundColor: '#fcfcfc' },
    title: { fontSize: 28, fontWeight: 'bold', color: '#003366', marginBottom: 20 },
    search: { backgroundColor: '#fff', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#eee', marginBottom: 20, fontSize: 16 },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 15, marginBottom: 15, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    plateNumber: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    date: { color: '#888', fontSize: 12 },
    cardBody: { flexDirection: 'row', gap: 15, marginBottom: 15 },
    info: { color: '#555', fontSize: 14 },
    cardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 10 },
    actionBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, backgroundColor: '#f9f9f9' },
    deleteBtn: { backgroundColor: '#fff0f0' },
    actionText: { fontWeight: '600', fontSize: 14, color: '#003366' },
    empty: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 }
});
