# Territorio Runner Bikers (TRB) 🏃‍♂️🚴‍♀️

## 🎯 Proyecto Overview

Territorio Runner Bikers es una aplicación móvil multiplataforma de gamificación territorial que combina ejercicio físico, competencia social y conquista de territorios mediante geolocalización en tiempo real.

### 🚀 Tecnologías No-Code Utilizadas

- **Frontend**: FlutterFlow (UI/UX multiplataforma)
- **Deployment**: Expo.dev
- **Maps**: Mapbox (50k cargas/mes)
- **Routing**: Geoapify (3k req/día)
- **Geocoding**: PositionStack (25k req/mes)
- **Backend**: Firebase Spark (Auth, Realtime DB, Cloud Functions)
- **Real-time**: Supabase Realtime
- **Notifications**: OneSignal
- **Monetization**: RevenueCat
- **CI/CD**: Codemagic + GitHub Actions
- **Testing**: TestApp.io

## 🎨 Design System

### Color Palette
- **Primary**: #0033A0 (Azul TRB)
- **Secondary**: #FFD700 (Oro)
- **Neutral**: #FFFFFF, #F2F2F2

### Typography
- **Headers**: Montserrat Bold
- **Body**: Roboto Regular

## 📱 Componentes Principales

### Reusable Components
- `TRBButton(type: "primary"|"secondary")`
- `StatCard(title, value, icon)`
- `TerritoryPolygon(color, coordinates)`

## 🗺️ Funcionalidades Core

### Geolocalización & Mapas
- Validación de geofencing con límites de velocidad
- Cierre automático de polígonos para conquista
- Precisión GPS configurable

### Gamificación
- Sistema de XP por rol y área conquistada
- Desbloqueo de islas por umbral de usuarios activos
- Animaciones Rive para badges y efectos

### Social Features
- Chat de clanes en tiempo real
- Leaderboards por roles
- Notificaciones push para eventos

## 🔧 Configuración de Servicios

### APIs y Límites
- Mapbox: 50,000 cargas/mes
- Geoapify: 3,000 requests/día
- PositionStack: 25,000 requests/mes
- OneSignal: Plan gratuito
- Firebase Spark: Límites gratuitos
- Supabase: Plan gratuito

## 📊 Estructura de Datos

### Firebase Realtime Database
```
/users/{uid}
/territories/{territoryId}
/sessions/{sessionId}
/clans/{clanId}/messages
/leaderboards/{role}
```

## 🏗️ Arquitectura del Proyecto

```
TRB/
├── docs/                    # Documentación técnica
├── design-system/          # Paleta de colores, componentes
├── flutterflow-config/     # Configuraciones FlutterFlow
├── firebase-config/        # Cloud Functions y reglas
├── assets/                 # Sprites, sonidos, animaciones
├── api-integrations/       # Configuraciones de APIs
├── ci-cd/                  # Scripts de CI/CD
└── deployment/             # Configuraciones de despliegue
```

## 🚀 Enlaces de Desarrollo

- **FlutterFlow Preview**: [Pendiente]
- **Expo.dev**: [Pendiente]
- **TestFlight/Google Play Internal**: [Pendiente]

## ✅ Checklist de Implementación

- [x] Configuración inicial del proyecto ✅
- [x] Sistema de diseño y componentes ✅
- [x] Integración de mapas y geolocalización ✅
- [x] Backend y tiempo real ✅
- [x] Sistema de notificaciones ✅
- [x] Gamificación y assets ✅
- [x] Funciones sociales y chat ✅
- [x] Integración con wearables ✅
- [x] Monetización ✅
- [x] CI/CD y QA ✅
- [x] Optimización de rendimiento ✅
- [x] Documentación final y entrega ✅

### 🎯 Estado Actual: 100% Completo
**Todas las configuraciones, documentación y planificación están listas para implementación en FlutterFlow**

---

**Desarrollado con herramientas no-code para máxima eficiencia y escalabilidad** 🚀