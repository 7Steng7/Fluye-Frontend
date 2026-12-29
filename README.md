# Fluye · interfaz

Interfaz web de Fluye, un tutor de inglés por voz que funciona completo en el computador de quien lo usa.

## Ver la demo

No necesita el backend, la tarjeta gráfica ni el micrófono: muestra datos de ejemplo y reproduce una conversación ya escrita, sin sonido.

```powershell
npm install
npm run demo
```

Abre http://127.0.0.1:5174.

`npm run build:demo` la deja en `dist-demo/`. Son archivos estáticos que se pueden publicar en cualquier hosting, también dentro de una subcarpeta.

## Versión real

Con el backend corriendo, `npm run dev` y abrir http://127.0.0.1:5173. Para compilarla, `npm run build`.

## Pruebas

`npm test` · `npm run lint` · `npm run typecheck`
