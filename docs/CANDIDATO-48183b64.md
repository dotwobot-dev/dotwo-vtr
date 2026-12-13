# VTR · candidato local 48183b64

Base34ea9cf1, rama forge/48183b64-beta. Sin publicación ni cambio de versión/dependencias.

- Control incorpora Cerrar salida y estado consultado al main, eventos de cierre y bloqueo de doble acción. Reabre sin perder el último medio/estado. La ventana de salida sigue sin controles.
- Nombre: contención flex/min-width y tooltip completo escapado, sin tocar datos/selección/metadatos.
- Dock: el arranque en desarrollo antes no fijaba icono (puede mostrar Electron). Ahora usa el PNG de marca; About comparte fuente y el PNG se incluye explícitamente. mac.icon/dmg.icon permanecen en icon.icns. No se atribuye el puntero de las fotos al icono. No se certifica el Dock real ni el bundle firmado sin prueba nativa.
- Comprobador adaptado de Teleprompter: consulta manual GitHub público, timeout8s/1MiB; estable por defecto, beta opt-in por sesión. DMG de repo/tag/arquitectura exactos; x64 Darwin17–18 legacy, >=19 moderno (macOS10.15), arm64 moderno. No autoUpdater ni instalación silenciosa. Solo abre descarga tras click explícito y oferta validada por main.

Validación: node --test tests/*.test.cjs; npm run check; navegador headless aislado si disponible. Fixtures sintéticas, no perfiles/medios humanos. No se usa escritorio humano, no se revalida HighSierra ni se certifican los tres binarios. La evidencia fotográfica referida por el handoff no está en este workspace: se implementan las observaciones autocontenidas aprobadas, no un análisis visual nuevo de originales.

Rollback local recuperable: revertir exclusivamente el commit de esta entrega en una tarea autorizada; no resetear la rama ni descartar cambios ajenos. Beta916ec41e sigue separada; no builds/firma/push/publicación en esta fase.
