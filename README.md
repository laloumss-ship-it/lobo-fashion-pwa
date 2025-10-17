Lobo Fashion — PWA (Dual Map)

Archivo listo para ejecutar como PWA en Android o escritorio.

Cómo usar localmente:
1. Descomprime el ZIP y abre `index.html` en un navegador moderno (Chrome recomendado).
2. Para usar Google Maps: en la consola del navegador define `window.__GMAP_API_KEY = 'TU_API_KEY'` antes de recargar, o edita la página para inyectar la API key.
   - Ejemplo (DevTools Console):
     `window.__GMAP_API_KEY = 'TU_API_KEY'; location.reload();`
3. Puedes instalar la PWA desde el menú del navegador (o usar el botón "Instalar").

Notas:
- Cuando estés offline, el mapa 2D local seguirá funcionando.
- Las fotos del comprobante se guardan en `localStorage` como data URLs. Para integrarlo con Firebase reemplaza la lógica de subida con tu SDK.
