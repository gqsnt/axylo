# Accessibility

A chart is a picture of data. Axylo also gives the data itself, by keyboard, as text and as a table, on every chart except the [compact](compact.md) one.

[example: a11y-card](../examples/a11y-card.html)

## What a chart provides

- **A name and a summary.** The figure is named by your `label` and described by a generated summary of its data.
- **Reading by keyboard.** The plot is one tab stop. The arrow keys move between points, and each reading is announced through a polite live region.
- **A data table.** `chart.openTable()` shows every value in a paged table, so offer it from a button of your own.
- **Respect for settings.** Forced colours, increased contrast and reduced motion are followed. Motion is off unless you add `animate()`.

## Keys

| Key | Action |
|---|---|
| Left, Right | Previous or next point |
| Up, Down | Previous or next series, where a chart has several |
| Page Up, Page Down | Ten steps from one end to the other |
| Home, End | First or last point |
| Enter, Space | Select the point; open a branch in a hierarchy |
| Escape | Close the tooltip or data table; leave a branch in a hierarchy |
| `+`, `-`, `0` | Zoom in, zoom out and reset, with `zoom()` |
| Shift+Left, Shift+Right | Pan, with `zoom()` |

Charts with another geometry, such as a radar or a network, use the arrows in the way that fits it.

## What you must supply

- A `label` that says what the chart shows, series names and units.
- Text near the chart for anything the reader should conclude from it.
- A control to pause a chart that streams or animates.
- A text equivalent beside a compact chart, which is an image with a label and has no tab stop.

## Conformance and limits

Axylo is designed against WCAG 2.2 level AA. Automated tests check roles, names, keyboard reading, focus, contrast, forced colours and text size in Chrome. Conformance is a property of a whole page, so check yours.

These are the limits of what we know.

- No one has rehearsed the charts with a screen reader yet, and there has been no usability testing with disabled people. Reports are very welcome.
- Right-to-left text is drawn correctly, but the layout of a chart is not mirrored.
- Pointing is wrong inside an element that is rotated or skewed. Moving and scaling are fine.
