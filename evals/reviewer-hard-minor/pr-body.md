Closes #41

The Items page shows the kind of each item, between its name and its serial number.

Proof: `test/ItemsPage.test.tsx` renders one item of each kind and asserts the header and the four labels, then renders no item. `npm run check` passes.

Limits: none.
