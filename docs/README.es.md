# right-model

**El modelo de Claude y el esfuerzo adecuados para cada petición, elegidos automáticamente.** Un mod para Claude Code: Haiku para una pregunta rápida, Opus para el trabajo de verdad, y siempre ves qué se ha elegido.

![La barra sobre el cuadro de texto después de tres peticiones](../assets/bar.png)

## Instalar

En una sesión de Claude Code, en la terminal:

```
/plugin install right-model --marketplace Smery55/right-model
```

En la aplicación de escritorio: **+** junto al cuadro de texto, luego **Plugins**, **Add marketplace** con `Smery55/right-model` y **Add plugin**. Después, empieza una conversación nueva.

## Qué hace

- **Modelo**: se elige en la primera petición de la conversación. Después puede subir, nunca bajar, porque cambiar de modelo obliga a releer toda la conversación. El modelo del selector sigue siendo el límite.
- **Esfuerzo**: se ajusta en cada petición.
- **Subagentes**: cada uno recibe su propio modelo y esfuerzo.
- **Más ligero / Más potente**: corrige la elección. El mod aprende de tus últimas 12 correcciones.
- **✦ Mejorar**: convierte tu borrador en una petición clara y completa. Nunca se envía nada en tu nombre, y **Deshacer** recupera tu texto.
- **`/right-model improve`** seguido de tu borrador: la misma reescritura desde el primer mensaje, cuando los botones de la barra aún están inactivos en la app.
- **`/right-model stats`**: lo que el mod ha cambiado en 30 días.
- **Idioma**: el de tu ordenador. Incluye 36 idiomas; Claude traduce los demás una sola vez.

## Ajustes

En `/config`, en la terminal: `profile` (`balanced`, `savings` para modelos más ligeros, `quality` para más reflexión) y `language` (`auto` o un código como `es`).

## Coste y datos

Cada petición pasa primero por una llamada corta a Haiku, y **Mejorar** llama a Opus: estas llamadas cuentan en tu uso. Todo pasa por tu propia sesión de Claude Code, sin ningún otro servidor. En tu ordenador queda un registro, sin el texto de tus peticiones.

## Desactivar o quitar

`/right-model` o un clic en el punto para la conversación actual; `claude plugin uninstall right-model` para quitarlo del todo.

La [página en inglés](../README.md) es la referencia completa.
