Programa VCR8X8 - Seguridad y Operacion

Requisitos acordados
- Acceso por IP (HTTPS opcional con certificado)
- Whitelist VPN: 10.16.0.0/24
- Logs en archivo: C:\Logs\programavcr8x8\access.log
- JWT: expiracion 8 horas
- Backups MongoDB: diario, 14 dias de retencion

Variables de entorno (backend/.env)
- JWT_EXPIRES_IN=8h
- VPN_CIDR=10.16.0.0/24
- ALLOW_LOCALHOST=true
- LOG_PATH=C:\Logs\programavcr8x8\access.log
- BACKUP_PATH=D:\Backups\programavcr8x8
- BACKUP_RETENTION_DAYS=14
- SSL_KEY_PATH= (opcional)
- SSL_CERT_PATH= (opcional)
- SSL_PFX_PATH= (opcional)
- SSL_PFX_PASSPHRASE= (opcional)

HTTPS por IP
- Si se usa IP, el certificado debe incluir la IP en el SAN.
- Opcion recomendada: dominio interno y certificado de CA interna.
- Para activar HTTPS, completar SSL_KEY_PATH y SSL_CERT_PATH, o SSL_PFX_PATH.
- Si el certificado no es valido, el backend cae a HTTP automaticamente.

Whitelist VPN
- Se bloquea todo acceso fuera de 10.16.0.0/24.
- Localhost sigue permitido si ALLOW_LOCALHOST=true.

Logs de acceso
- Se registra: fecha, IP, metodo, ruta, status, tiempo.
- Archivo: C:\Logs\programavcr8x8\access.log

Backups MongoDB
- Script: backend\scripts\backup.ps1
- Requiere mongodump en PATH.
- Usa MONGODB_URI y BACKUP_PATH del entorno.
- Retencion configurada con BACKUP_RETENTION_DAYS.

Programar backups (Windows Task Scheduler)
1) Crear tarea diaria (ej. 02:00).
2) Accion:
   - Programa: powershell.exe
   - Argumentos:
     -NoProfile -ExecutionPolicy Bypass -File "C:\Users\pacog\Desktop\programavcr8x8\backend\scripts\backup.ps1"
3) Variables de entorno:
   - MONGODB_URI, BACKUP_PATH, BACKUP_RETENTION_DAYS deben estar definidas a nivel de sistema o usuario.

Notas
- Tras cambiar .env, reiniciar el backend.
