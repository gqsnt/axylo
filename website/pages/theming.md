# Theming

Charts inherit your page's font and text colour and follow its colour scheme. Everything else is a CSS custom property.

```css
.dashboard {
  --axylo-series-1: #1f6054;
  --axylo-grid: #e4e8e0;
}
```

[example: theme-tokens](../examples/theme-tokens.html)

## Custom properties

Set them on the chart's element or any ancestor.

[table: theme tokens](../data/tokens.mjs)

The series colours are made to be told apart next to each other in both schemes. A chart with more than eight series repeats them with a dash pattern.

## One colour per series

Set `color` on a series to fix it. Give a series the same colour in every chart where it means the same thing.

[example: theme-colors](../examples/theme-colors.html)

[example: wide-keys](../examples/wide-keys.html)

## Dark mode

Charts use the `color-scheme` of their element. Set it on the page, or on any part of it.

[example: theme-toggle](../examples/theme-toggle.html)

## The stylesheet

| File | Contents |
|---|---|
| `axylo/style.css` | Everything. Import or link it once. |
| `axylo/base.css` | The chart itself, without features such as the tooltip or the legend. |

Features imported from `axylo/features/*` bring their own rules through constructable stylesheets, which a Content Security Policy allows, so they also work with `base.css`. When you use the complete `style.css`, you can import the same features from `axylo/features/external-css` and leave those rules out of your JavaScript.

A chart in a shadow root needs the stylesheet inside that root.
