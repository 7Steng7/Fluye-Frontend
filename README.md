# Fluye · interfaz

Interfaz web de Fluye, un tutor de inglés por voz que funciona completo en el computador de quien lo usa.

## Ver la demo

**[Abrir la demo](https://7steng7.github.io/Fluye-Frontend/)**

No necesita el backend, la tarjeta gráfica ni el micrófono: muestra datos de ejemplo y reproduce una conversación ya escrita, sin sonido. Para correrla en tu equipo:

```powershell
npm install
npm run demo
```

Abre http://127.0.0.1:5174.

`npm run build:demo` la deja en `dist-demo/`. Son archivos estáticos que se pueden publicar en cualquier hosting, también dentro de una subcarpeta.

## Versión real

Necesita el [backend de Fluye](https://github.com/7Steng7/Fluye-Backend). Con él corriendo, `npm run dev` y abrir http://127.0.0.1:5173. Para compilarla, `npm run build`.

## Pruebas

`npm test` · `npm run lint` · `npm run typecheck`
