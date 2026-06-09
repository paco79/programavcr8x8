# Instalacion y seguridad (Intranet Windows)

Este documento describe como instalar el programa en una intranet Windows y las variantes de seguridad recomendadas.

## Arquitectura recomendada (intranet)
- Cliente web (navegador) dentro de VPN/intranet
- Frontend estatico (Vite build) servido por IIS o Nginx
- API Node.js (backend) con Express
- MongoDB (servidor interno o servicio gestionado interno)

## Requisitos
- Windows Server 2019/2022 (o similar)
- Node.js LTS (v18 o v20)
- MongoDB (servidor interno o servicio gestionado)
- Certificado TLS para HTTPS interno

## Variables de entorno
Backend: `backend/.env` (ver `backend/.env.example`)
- `MONGODB_URI`
- `JWT_SECRET`
- `CORS_ORIGINS`
- `UPLOAD_MAX_MB`
- `UPLOAD_MIMES`

Frontend: `frontend/.env` (ver `frontend/.env.example`)
- `VITE_API_BASE_URL`

## Variante de seguridad - niveles

### Basica (intranet minima)
- VPN y firewall interno
- HTTPS terminado en reverse proxy
- JWT y contraseñas con hash
- CORS restringido al dominio interno

### Reforzada (recomendada)
- Todo lo anterior
- Rate limiting en API y login
- Headers de seguridad (Helmet)
- Sanitizacion de entradas Mongo
- Limites de subida y tipos de archivos permitidos
- Proteccion de ficheros de subida con autenticacion
- Backups diarios de base de datos
- Logs centralizados

### Alta (empresa grande / cumplimiento)
- Todo lo anterior
- SSO corporativo (SAML/OIDC)
- Roles y permisos (lectura/edicion/administracion)
- Auditoria de cambios (quien cambia que y cuando)
- WAF interno / IDS
- Escalado horizontal y alta disponibilidad

## Instalacion (Windows Server)

### 1) Backend (API)
1. Copiar la carpeta `backend` al servidor.
2. Crear `.env` en `backend` usando `backend/.env.example`.
3. Instalar dependencias:
   - `npm install`
4. Arrancar en modo servicio (elige una opcion):
   - Opcion A: PM2
     - `npm install -g pm2`
     - `pm2 start src/server.js --name vehicle-logbook-api`
     - `pm2 save`
     - Configurar PM2 para arrancar con Windows (pm2-windows-service)
   - Opcion B: NSSM
     - Instalar NSSM
     - Crear servicio apuntando a `node.exe` con argumento `src/server.js`

### 2) Frontend (UI)
1. Copiar la carpeta `frontend` al servidor de frontend.
2. Crear `.env` en `frontend` con `VITE_API_BASE_URL` apuntando al API interno.
3. Instalar dependencias y generar build:
   - `npm install`
   - `npm run build`
4. Servir el contenido de `frontend/dist` con IIS o Nginx.

### 3) Reverse proxy (IIS recomendado)
- Habilitar HTTPS en IIS.
- Configurar URL Rewrite + ARR para redirigir `/api` al backend (puerto 3001).
- Asegurar que el dominio interno coincide con `CORS_ORIGINS`.

### 4) Red y firewall
- Abrir solo puertos necesarios (443 para HTTPS).
- Restringir acceso al API desde la intranet/VPN.

## Configuracion de seguridad aplicada en el backend
- CORS con lista blanca (`CORS_ORIGINS`)
- Rate limit global y especifico en login
- Helmet (headers de seguridad)
- Sanitizacion Mongo
- Subidas limitadas por tamano y MIME
- Archivos protegidos por token en `/api/files/...`
- Validacion de variables criticas en arranque

## Operacion y mantenimiento
- Backups diarios de MongoDB
- Rotacion de logs y alertas
- Renovacion de certificados TLS
- Actualizaciones de Node y dependencias

## Checklist de despliegue
- [ ] `JWT_SECRET` largo y seguro
- [ ] `CORS_ORIGINS` configurado a dominio interno
- [ ] HTTPS habilitado
- [ ] Firewall restringido
- [ ] Backups funcionando
- [ ] Usuarios y permisos definidos

## Notas
Si se habilita acceso desde Internet, se recomienda SSO, WAF, MFA y monitorizacion avanzada.
