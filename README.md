# The Roll of English Monarchs

A small learning app for the kings and queens of England, styled as a medieval scroll.
Open `index.html` in a browser; there is no build step.

- **The Roll** – every monarch grouped by royal house, with reign dates, length of reign and a fact. Type a year to see who was on the throne. Switch to **Family tree** to see how each monarch descends from the last, including the relatives who linked them.
- **Study Cards** – flashcards (name → dates, dates → name, or name → who came next). Cards you find hard come back more often.
- **Quiz** – who came before/after, who reigned in a given year, when a reign began, who reigned longer.
- **In Order** – put a set of monarchs into the right sequence.
- **The Rhyme** – the traditional “Willie, Willie, Harry, Stee” mnemonic, line by line.

Use *Focus on* to drill one era or royal house, and tick *Kings before 1066* to add the Anglo-Saxon and Danish kings from Æthelstan.
Progress is stored in the browser's local storage.

Data lives in `data.js`; the royal arms for each house are drawn in `heraldry.js`.
