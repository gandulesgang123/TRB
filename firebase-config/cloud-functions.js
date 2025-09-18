// Firebase Cloud Functions para TRB
// Configuración no-code para FlutterFlow

const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

// Función: onLocationUpdate
// Valida velocidad y añade punto al polígono
exports.onLocationUpdate = functions.database.ref('/users/{uid}/location')
    .onUpdate(async (change, context) => {
        const uid = context.params.uid;
        const newLocation = change.after.val();
        const previousLocation = change.before.val();
        
        try {
            // Validar velocidad
            const speed = calculateSpeed(previousLocation, newLocation);
            const maxSpeed = await getMaxSpeedForUser(uid);
            
            if (speed > maxSpeed) {
                console.log(`Speed violation for user ${uid}: ${speed} km/h`);
                return null;
            }
            
            // Validar precisión GPS
            if (newLocation.accuracy > 10) {
                console.log(`GPS accuracy too low for user ${uid}: ${newLocation.accuracy}m`);
                return null;
            }
            
            // Añadir punto al polígono activo
            await addPointToActivePolygon(uid, newLocation);
            
            // Verificar si el polígono se ha cerrado
            const polygonClosed = await checkPolygonClosure(uid);
            if (polygonClosed) {
                await triggerTerritoryConquest(uid);
            }
            
            return null;
        } catch (error) {
            console.error('Error in onLocationUpdate:', error);
            return null;
        }
    });

// Función: onPolygonClose
// Asigna propiedad territorial y dispara notificación
exports.onPolygonClose = functions.database.ref('/sessions/{sessionId}/territoriesAffected/{territoryId}')
    .onCreate(async (snapshot, context) => {
        const sessionId = context.params.sessionId;
        const territoryId = context.params.territoryId;
        const territoryData = snapshot.val();
        
        try {
            if (territoryData.action === 'conquered') {
                // Obtener datos de la sesión
                const sessionSnapshot = await admin.database()
                    .ref(`/sessions/${sessionId}`)
                    .once('value');
                const session = sessionSnapshot.val();
                
                // Calcular área del territorio
                const area = await calculateTerritoryArea(territoryId);
                
                // Calcular XP basado en rol y área
                const xp = calculateXP(session.userId, area);
                
                // Actualizar territorio
                await admin.database().ref(`/territories/${territoryId}`).update({
                    'properties/ownerId': session.userId,
                    'properties/state': 'conquered',
                    'properties/conqueredAt': admin.database.ServerValue.TIMESTAMP,
                    'properties/defenseEndsAt': admin.database.ServerValue.TIMESTAMP + (10 * 60 * 1000), // 10 minutos
                    'properties/xpValue': xp
                });
                
                // Actualizar estadísticas del usuario
                await updateUserStats(session.userId, xp, area);
                
                // Enviar notificación
                await sendTerritoryConqueredNotification(session.userId, territoryId);
                
                // Actualizar leaderboards
                await updateLeaderboards(session.userId, xp);
            }
            
            return null;
        } catch (error) {
            console.error('Error in onPolygonClose:', error);
            return null;
        }
    });

// Función: onDefenseCountdown
// Maneja el countdown de defensa territorial
exports.onDefenseCountdown = functions.database.ref('/territories/{territoryId}/properties/defenseEndsAt')
    .onUpdate(async (change, context) => {
        const territoryId = context.params.territoryId;
        const defenseEndsAt = change.after.val();
        
        if (defenseEndsAt && defenseEndsAt > Date.now()) {
            // Programar función para cuando termine la defensa
            const delay = defenseEndsAt - Date.now();
            
            setTimeout(async () => {
                try {
                    // Verificar si el territorio sigue siendo del mismo dueño
                    const territorySnapshot = await admin.database()
                        .ref(`/territories/${territoryId}`)
                        .once('value');
                    const territory = territorySnapshot.val();
                    
                    if (territory && territory.properties.defenseEndsAt === defenseEndsAt) {
                        // Fortificar territorio
                        await admin.database().ref(`/territories/${territoryId}/properties`).update({
                            state: 'fortified',
                            defenseEndsAt: null
                        });
                        
                        // Notificar al dueño
                        await sendTerritoryFortifiedNotification(territory.properties.ownerId, territoryId);
                    }
                } catch (error) {
                    console.error('Error in defense countdown:', error);
                }
            }, delay);
        }
        
        return null;
    });

// Función: updateLeaderboards
// Actualiza leaderboards en tiempo real
exports.updateLeaderboards = functions.database.ref('/users/{uid}/stats/xp')
    .onUpdate(async (change, context) => {
        const uid = context.params.uid;
        const newXP = change.after.val();
        
        try {
            // Obtener datos del usuario
            const userSnapshot = await admin.database()
                .ref(`/users/${uid}/profile`)
                .once('value');
            const user = userSnapshot.val();
            
            if (!user) return null;
            
            // Actualizar leaderboard global diario
            await admin.database().ref(`/leaderboards/global/daily/${uid}`).set({
                displayName: user.displayName,
                xp: newXP,
                rank: 0 // Se calculará en otra función
            });
            
            // Actualizar leaderboard por rol
            await admin.database().ref(`/leaderboards/byRole/${user.role}s/${uid}`).set({
                displayName: user.displayName,
                xp: newXP,
                rank: 0
            });
            
            // Recalcular rankings
            await recalculateRankings();
            
            return null;
        } catch (error) {
            console.error('Error updating leaderboards:', error);
            return null;
        }
    });

// Función: checkIslandUnlock
// Verifica si se debe desbloquear una nueva isla
exports.checkIslandUnlock = functions.database.ref('/users/{uid}')
    .onUpdate(async (change, context) => {
        try {
            // Contar usuarios activos
            const activeUsers = await countActiveUsers();
            
            // Verificar islas bloqueadas
            const islandsSnapshot = await admin.database()
                .ref('/islands')
                .orderByChild('isUnlocked')
                .equalTo(false)
                .once('value');
            
            const islands = islandsSnapshot.val();
            if (!islands) return null;
            
            for (const islandId in islands) {
                const island = islands[islandId];
                if (activeUsers >= island.unlockThreshold) {
                    // Desbloquear isla
                    await admin.database().ref(`/islands/${islandId}`).update({
                        isUnlocked: true,
                        unlockedAt: admin.database.ServerValue.TIMESTAMP,
                        currentActiveUsers: activeUsers
                    });
                    
                    // Notificar a todos los usuarios
                    await sendIslandUnlockedNotification(islandId, island.name);
                    break; // Solo desbloquear una isla por vez
                }
            }
            
            return null;
        } catch (error) {
            console.error('Error checking island unlock:', error);
            return null;
        }
    });

// Funciones auxiliares
function calculateSpeed(prevLocation, newLocation) {
    if (!prevLocation || !newLocation) return 0;
    
    const timeDiff = (newLocation.timestamp - prevLocation.timestamp) / 1000; // segundos
    const distance = getDistanceFromLatLonInKm(
        prevLocation.latitude, prevLocation.longitude,
        newLocation.latitude, newLocation.longitude
    );
    
    return (distance / timeDiff) * 3600; // km/h
}

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radio de la Tierra en km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function deg2rad(deg) {
    return deg * (Math.PI/180);
}

async function getMaxSpeedForUser(uid) {
    const userSnapshot = await admin.database()
        .ref(`/users/${uid}/profile/role`)
        .once('value');
    const role = userSnapshot.val();
    
    const speedLimits = {
        'walker': 8,
        'runner': 25,
        'cyclist': 50
    };
    
    return speedLimits[role] || 25;
}

function calculateXP(userId, area) {
    const baseXP = 10;
    const areaMultiplier = 0.1;
    return Math.floor(baseXP + (area * areaMultiplier));
}

async function sendTerritoryConqueredNotification(userId, territoryId) {
    // Implementar con OneSignal
    console.log(`Sending territory conquered notification to user ${userId} for territory ${territoryId}`);
}

async function sendIslandUnlockedNotification(islandId, islandName) {
    // Implementar con OneSignal para todos los usuarios
    console.log(`Sending island unlocked notification for ${islandName}`);
}

async function countActiveUsers() {
    const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
    const activeUsersSnapshot = await admin.database()
        .ref('/users')
        .orderByChild('profile/lastActive')
        .startAt(oneDayAgo)
        .once('value');
    
    return Object.keys(activeUsersSnapshot.val() || {}).length;
}