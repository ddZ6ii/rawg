# RAWG

A game discovery app: users browse a catalogue of video games and narrow it down to the games they care about.

## Language

### Browsing games

**Game query**:
The full set of criteria that decides which games are listed and in what order: the **Filters**, the **Search term** and the **Sort order**.
_Avoid_: Query params, game filters

**Filter**:
A constraint on a **Genre** or a **Platform** that removes games from the list. Filters are counted as "active" and are reset together; the **Search term** and the **Sort order** are not Filters.
_Avoid_: Using "filter" for search or sorting

**Search term**:
Free text that narrows the list to games whose name matches it. Cleared on its own, never by resetting the **Filters**.
_Avoid_: Query, keyword

**Typing session**:
A run of typing in the search box that the browser history records as a single entry: Back returns to the view the user started typing from. Any other change to the **Game query**, or "Clear search", ends it; going Back to an entry it created resumes it.
_Avoid_: Search session

**Page**:
A batch of the games listed for a **Game query**, always the same size; scrolling near the end of the list adds the next one below the games already shown. Not part of the **Game query**: reloading or sharing a view starts again at the first Page.
_Avoid_: Batch, chunk, offset

**Sort order**:
The single order the listed games appear in. There is always exactly one; when none is chosen, it is relevance.
_Avoid_: Ordering, sort filter

**Genre**:
A category of games, such as Action or Puzzle. A game can belong to several.
_Avoid_: Category, tag

**Platform**:
A family of devices games run on, such as PlayStation or PC, grouping its individual consoles or systems.
_Avoid_: Console, device, parent platform
