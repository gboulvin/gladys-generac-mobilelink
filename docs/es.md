# Generac MobileLink

Generadores Generac y Honeywell: estado, alertas, horas de uso

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **Generac MobileLink** y pulse **Instalar**.

## Configuración

MobileLink no tiene API pública (ni local: esta integración usa solo la **nube**). Como la integración de Home Assistant que reproduce ([ha-generac](https://github.com/binarydev/ha-generac)), lee los mismos datos que la aplicación web de MobileLink:

1. Inicie sesión en [app.mobilelinkgen.com](https://app.mobilelinkgen.com) en su navegador.
2. En las herramientas de desarrollo (pestaña Red), copie la cabecera `Cookie` de una petición a ese sitio.
3. Péguela en **Cookie de sesión**, ajuste el **Intervalo de actualización** (60 s mínimo), guarde y pulse **Probar la conexión**.

La cookie caduca de vez en cuando: pegue una nueva cuando el estado indique que la sesión caducó. Se guarda como secreto y nunca se registra.

## Dispositivos

Cada generador de su cuenta se ofrece en la pestaña Descubrimiento, con: estado (texto), en marcha, conectado a la nube, nivel de alerta (0 ninguna, 1 mantenimiento, 2 advertencia), horas de uso y tensión de la batería (cuando MobileLink las informa).

## Escenas y paneles

**Disparadores**: estado del generador cambiado, alerta del generador (advertencia o mantenimiento), conexión del generador cambiada (en línea o sin conexión). Cada uno se dispara una vez por cambio, con filtros por generador.

**Acción**: actualizar los generadores (salidas: encontrados, en marcha, con alerta).

**Widget**: _Generadores_ muestra el estado de cada generador, con un botón de actualización.

## Límites

Los puntos de acceso de MobileLink no están documentados por Generac y pueden cambiar. No se ofrece el control del generador (arranque/parada).

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-generac-mobilelink/issues).
