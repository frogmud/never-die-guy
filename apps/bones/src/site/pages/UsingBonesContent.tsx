// The published guide body. Section IDs are permanent links for both reader layouts.
import { FIGMA_LIBRARY } from '../content';
export function UsingBonesContent() {
  const kitUrl = FIGMA_LIBRARY ?? undefined;
  return (
    <>
      <h1 id="bones-guide-using-bones" tabIndex={-1}>Using BONES</h1>
      <p>The NEVER DIE GUY design system. Dark, dense, drag-n-drop.</p>
      <p><a href="https://neverdie.design" target="_blank" rel="noopener noreferrer">neverdie.design</a> · <code>@neverdieguy/tokens</code> · <code>@neverdieguy/ui</code></p>
      <p>v1.0.0 · 46 components · dark theme</p>
      <h2 id="bones-guide-build-a-wiki-article" tabIndex={-1}>Build a wiki article</h2>
      <p>Open Detective Dr. Clausen at both widths. Read down to the first paragraph, then find the source for a claim. Those two paths explain most of the article’s structure. <a href={kitUrl} target="_blank" rel="noopener noreferrer">Desktop and mobile examples in the kit</a></p>
      <ol>
        <li><strong>Orient the reader.</strong> In the Clausen example, “Wiki / Characters” establishes where you are. The article title names the subject. The line beneath it explains the spoiler scope and what bracketed page numbers do. Keep those three jobs distinct. <a href="https://neverdie.design/components/page-header" target="_blank" rel="noopener noreferrer">Page Header</a></li>
        <li><strong>Put lookup facts together.</strong> Category and first appearance belong in the Infobox. The lead paragraph explains why the character matters. Use the hidden status variant when the value itself would reveal a spoiler. Check that showing it keeps the label attached to the value. <a href="https://neverdie.design/components/infobox" target="_blank" rel="noopener noreferrer">Infobox variants</a></li>
        <li><strong>Give a long article reading stops.</strong> Set the lead and main paragraphs in Role / Body 1. Add a section title where the reader’s question changes. In the example, “Equipment” gives readers a direct route to what Clausen carries. <a href="https://neverdie.design/foundations/type#ramp" target="_blank" rel="noopener noreferrer">Typography specimens</a></li>
        <li><strong>Attach evidence to the claim.</strong> Put a Page Cite Mark beside the sentence supported by a comic page. A page range such as [79–80] belongs under References. A lettered note such as [a] belongs under Notes. For a preview, choose Reader, Wiki or External according to where the link lands. On mobile, make the citation operable by tap. <a href="https://neverdie.design/components/cite-mark" target="_blank" rel="noopener noreferrer">Cite Mark</a> · <a href="https://neverdie.design/components/link-preview" target="_blank" rel="noopener noreferrer">Link Preview</a></li>
      </ol>
      <p><strong>Read it at 400 px.</strong> Can you reach the lead, reveal a hidden fact, and tell which sentence owns a citation? Use the paired frames to check the reading order. Their copy illustrates the layout and dates from the September type pass.</p>
      <h2 id="bones-guide-build-a-wiki-browse-screen" tabIndex={-1}>Build a wiki browse screen</h2>
      <p>The Diepedia grid lets someone find a subject before they know its article title. Start with the category choice, then the group heading, then the entries. The example puts “Characters (8)” above names such as Never Die Guy and Stitch-Up Girl. <a href={kitUrl} target="_blank" rel="noopener noreferrer">Browse grid example in the kit</a></p>
      <p>Keep the category available while the reader scans. Use the name as the identifying text on each card. Check an entry with a short name and one with a long name side by side. When the grid narrows, give the long name room to wrap before sacrificing the part that distinguishes it from another entry.</p>
      <h2 id="bones-guide-show-an-empty-list" tabIndex={-1}>Show an empty list</h2>
      <p>A list with nothing in it still owes the reader two things: what is missing, and the way out. Empty State draws the skull from the mark, one line and one button, in place of the rows. The Data Table's Empty variant shows it under the toolbar, with no header row over nothing. <a href="https://neverdie.design/components/data-table#variants" target="_blank" rel="noopener noreferrer">Data Table states</a> · <a href="https://neverdie.design/components/empty-state" target="_blank" rel="noopener noreferrer">Empty State</a></p>
      <div className="bones-guide-table" role="region" aria-labelledby="bones-guide-show-an-empty-list" tabIndex={0}>
        <table className="bones-guide-wide-table">
          <thead>
            <tr>
              <th scope="col">Example</th>
              <th scope="col">Message</th>
              <th scope="col">Action</th>
              <th scope="col">Jaw</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>A search with no match</td>
              <td>Name the words: No articles match “asdas”</td>
              <td>Clear search</td>
              <td>Gape: one drop and a hold</td>
            </tr>
            <tr>
              <td>A list nobody has filled</td>
              <td>Nothing saved yet, then a sentence on how to fill it</td>
              <td>Go where it gets filled: Browse the Diepedia</td>
              <td>Speak: three short bites</td>
            </tr>
            <tr>
              <td>Nothing to do about it</td>
              <td>No articles in this view</td>
              <td>None</td>
              <td>Still</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>The jaw moves once, when the state arrives, in whole steps. It answers the list changing and holds still for a hover. Jaw=Shut and Jaw=Open in the set are the two frames of that motion.</p>
      <h2 id="bones-guide-build-a-settings-list" tabIndex={-1}>Build a settings list</h2>
      <p>Choose the Setting Row variant by what happens when someone uses the row. The BONES examples show the distinction in three lines. <a href="https://neverdie.design/components/setting-row#example" target="_blank" rel="noopener noreferrer">Setting Row examples</a></p>
      <div className="bones-guide-table" role="region" aria-labelledby="bones-guide-build-a-settings-list" tabIndex={0}>
        <table className="bones-guide-wide-table">
          <thead>
            <tr>
              <th scope="col">Example</th>
              <th scope="col">Variant</th>
              <th scope="col">What the row needs to say</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Sound effects</td>
              <td>Switch</td>
              <td>Name the preference and explain what changes. “Dice and bills make a sound” gives the switch a concrete consequence.</td>
            </tr>
            <tr>
              <td>Difficulty</td>
              <td>Value</td>
              <td>Show the current choice, such as “Nightmare,” beside the setting. Keep its effect on loot and damage in the supporting line.</td>
            </tr>
            <tr>
              <td>Account</td>
              <td>Chevron</td>
              <td>Use the supporting line for sign-in context. The chevron signals that another view holds the details.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>When you set a label beside supporting text, the label is 15 px and the text is 16 px on a desktop, and both are 15 px on a phone. Role / Control uses Medium with 20 px leading for the action. Role / Body 2 uses Regular for the explanation, with 24 px leading on a desktop and 22 px on a phone. <a href="https://neverdie.design/components/setting-row#variants" target="_blank" rel="noopener noreferrer">Setting Row variants</a> · <a href="https://neverdie.design/foundations/type#ramp" target="_blank" rel="noopener noreferrer">Live type specimens</a></p>
      <h2 id="bones-guide-choose-an-icon-action" tabIndex={-1}>Choose an icon action</h2>
      <p>For a familiar action that repeats in a toolbar, try IconButton. Give it an accessible name that describes the action, such as “Open menu.” When a new reader needs the word to predict the result, keep a visible label. Check the small and default sizes in the row where the control will appear. <a href="https://neverdie.design/components/icon-button#variants" target="_blank" rel="noopener noreferrer">IconButton states and sizes</a> · <a href="https://neverdie.design/components/menu#example" target="_blank" rel="noopener noreferrer">Menu example</a></p>
      <h2 id="bones-guide-look-up-a-foundation" tabIndex={-1}>Look up a foundation</h2>
      <p>Choose colors by the role they represent. A rare item and a cyan accent can share a hex value while serving different purposes. Compare spacing and shape at the size of the actual component. The live specimens hold the values.</p>
      <p><a href="https://neverdie.design/foundations/colour" target="_blank" rel="noopener noreferrer">Color swatches</a> · <a href="https://neverdie.design/foundations/type" target="_blank" rel="noopener noreferrer">Typography</a> · <a href="https://neverdie.design/foundations/space#breakpoints" target="_blank" rel="noopener noreferrer">Layout</a> · <a href="https://neverdie.design/foundations/space#spacing" target="_blank" rel="noopener noreferrer">Spacing</a> · <a href="https://neverdie.design/foundations/space#radius" target="_blank" rel="noopener noreferrer">Corner radius</a></p>
      <h2 id="bones-guide-component-and-asset-index" tabIndex={-1}>Component and asset index</h2>
      <h3 id="bones-guide-foundations" tabIndex={-1}>Foundations</h3>
      <div className="bones-guide-table" role="region" aria-labelledby="bones-guide-foundations" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Entry</th>
              <th scope="col">Specification</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Foundations</td>
              <td>color · type · role ramp · spacing · radius</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p><strong>Links</strong></p>
      <ul>
        <li><a href="https://neverdie.design/foundations/colour" target="_blank" rel="noopener noreferrer">Foundations docs</a></li>
      </ul>
      <h3 id="bones-guide-input" tabIndex={-1}>Input</h3>
      <div className="bones-guide-table" role="region" aria-labelledby="bones-guide-input" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Entry</th>
              <th scope="col">Specification</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Button</td>
              <td>30 variants · 5 styles · 3 states</td>
            </tr>
            <tr>
              <td>Menu Button</td>
              <td>16 variants · red / yellow / neutral / blue · pixel / sans face</td>
            </tr>
            <tr>
              <td>Icon Button</td>
              <td>square · default / hover / disabled</td>
            </tr>
            <tr>
              <td>Chip</td>
              <td>10 variants · solid + outline</td>
            </tr>
            <tr>
              <td>Text Field</td>
              <td>3 states · default / focus / error</td>
            </tr>
            <tr>
              <td>Textarea</td>
              <td>multi-line · default / focus / error</td>
            </tr>
            <tr>
              <td>Select</td>
              <td>field + chevron · 4 states</td>
            </tr>
            <tr>
              <td>Autocomplete</td>
              <td>search + suggestion list</td>
            </tr>
            <tr>
              <td>Checkbox</td>
              <td>unchecked / checked / indeterminate / disabled</td>
            </tr>
            <tr>
              <td>Switch</td>
              <td>2 states · off / on</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p><strong>Links</strong></p>
      <ul>
        <li><a href="https://neverdie.design/components/button" target="_blank" rel="noopener noreferrer">Button docs</a></li>
        <li><a href="https://neverdie.design/components/menu-button" target="_blank" rel="noopener noreferrer">Menu Button docs</a></li>
        <li><a href="https://neverdie.design/components/icon-button" target="_blank" rel="noopener noreferrer">Icon Button docs</a></li>
        <li><a href="https://neverdie.design/components/chip" target="_blank" rel="noopener noreferrer">Chip docs</a></li>
        <li><a href="https://neverdie.design/components/text-field" target="_blank" rel="noopener noreferrer">Text Field docs</a></li>
        <li><a href="https://neverdie.design/components/textarea" target="_blank" rel="noopener noreferrer">Textarea docs</a></li>
        <li><a href="https://neverdie.design/components/select" target="_blank" rel="noopener noreferrer">Select docs</a></li>
        <li><a href="https://neverdie.design/components/autocomplete" target="_blank" rel="noopener noreferrer">Autocomplete docs</a></li>
        <li><a href="https://neverdie.design/components/checkbox" target="_blank" rel="noopener noreferrer">Checkbox docs</a></li>
        <li><a href="https://neverdie.design/components/switch" target="_blank" rel="noopener noreferrer">Switch docs</a></li>
      </ul>
      <h3 id="bones-guide-surfaces-and-layout" tabIndex={-1}>Surfaces and layout</h3>
      <div className="bones-guide-table" role="region" aria-labelledby="bones-guide-surfaces-and-layout" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Entry</th>
              <th scope="col">Specification</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Base Card</td>
              <td>2 surfaces · paper + elevated</td>
            </tr>
            <tr>
              <td>Item Card</td>
              <td>media slot · vertical / horizontal</td>
            </tr>
            <tr>
              <td>Full Art Card</td>
              <td>full-bleed art · character / plain</td>
            </tr>
            <tr>
              <td>Card Header</td>
              <td>title + count · external action</td>
            </tr>
            <tr>
              <td>Infobox</td>
              <td>2 variants · status hidden / shown · portrait slot, caption, label over value rows</td>
            </tr>
            <tr>
              <td>Wiki Card</td>
              <td>2 variants · chip shown / hidden · 4:3 art over name over category</td>
            </tr>
            <tr>
              <td>Chrome</td>
              <td>nav rail · top bar · footer · phone drawer</td>
            </tr>
            <tr>
              <td>Page Header</td>
              <td>breadcrumb + title</td>
            </tr>
            <tr>
              <td>Section Header</td>
              <td>title + subtitle · optional action</td>
            </tr>
            <tr>
              <td>Dialog Header</td>
              <td>modal title + close</td>
            </tr>
            <tr>
              <td>Dialog</td>
              <td>modal surface · one / two actions · brand tone</td>
            </tr>
            <tr>
              <td>Artwork Placeholder</td>
              <td>the empty image · 3 ratios · eyebrow / label / note</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p><strong>Links</strong></p>
      <ul>
        <li><a href="https://neverdie.design/components/base-card" target="_blank" rel="noopener noreferrer">Base Card docs</a></li>
        <li><a href={kitUrl} target="_blank" rel="noopener noreferrer">Item Card in the kit</a></li>
        <li><a href={kitUrl} target="_blank" rel="noopener noreferrer">Full Art Card in the kit</a></li>
        <li><a href="https://neverdie.design/components/card-header" target="_blank" rel="noopener noreferrer">Card Header docs</a></li>
        <li><a href="https://neverdie.design/components/infobox" target="_blank" rel="noopener noreferrer">Infobox docs</a></li>
        <li><a href="https://neverdie.design/components/wiki-card" target="_blank" rel="noopener noreferrer">Wiki Card docs</a></li>
        <li><a href="https://neverdie.design/components/chrome" target="_blank" rel="noopener noreferrer">Chrome docs</a></li>
        <li><a href="https://neverdie.design/components/page-header" target="_blank" rel="noopener noreferrer">Page Header docs</a></li>
        <li><a href="https://neverdie.design/components/section-header" target="_blank" rel="noopener noreferrer">Section Header docs</a></li>
        <li><a href="https://neverdie.design/components/dialog-header" target="_blank" rel="noopener noreferrer">Dialog Header docs</a></li>
        <li><a href="https://neverdie.design/components/dialog" target="_blank" rel="noopener noreferrer">Dialog docs</a></li>
        <li><a href="https://neverdie.design/components/artwork-placeholder" target="_blank" rel="noopener noreferrer">Artwork Placeholder docs</a></li>
      </ul>
      <h3 id="bones-guide-navigation" tabIndex={-1}>Navigation</h3>
      <div className="bones-guide-table" role="region" aria-labelledby="bones-guide-navigation" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Entry</th>
              <th scope="col">Specification</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Tabs</td>
              <td>active / inactive · underline</td>
            </tr>
            <tr>
              <td>Drawer</td>
              <td>side panel · default / empty</td>
            </tr>
            <tr>
              <td>Menu</td>
              <td>list box · item states + panel</td>
            </tr>
            <tr>
              <td>List Item Row</td>
              <td>thumb · name · value</td>
            </tr>
            <tr>
              <td>Setting Row</td>
              <td>label + switch</td>
            </tr>
            <tr>
              <td>Link</td>
              <td>text link · 5 states</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p><strong>Links</strong></p>
      <ul>
        <li><a href="https://neverdie.design/components/tab" target="_blank" rel="noopener noreferrer">Tabs docs</a></li>
        <li><a href="https://neverdie.design/components/drawer" target="_blank" rel="noopener noreferrer">Drawer docs</a></li>
        <li><a href="https://neverdie.design/components/menu" target="_blank" rel="noopener noreferrer">Menu docs</a></li>
        <li><a href="https://neverdie.design/components/list-item-row" target="_blank" rel="noopener noreferrer">List Item Row docs</a></li>
        <li><a href="https://neverdie.design/components/setting-row" target="_blank" rel="noopener noreferrer">Setting Row docs</a></li>
        <li><a href="https://neverdie.design/components/link" target="_blank" rel="noopener noreferrer">Link docs</a></li>
      </ul>
      <h3 id="bones-guide-data-display" tabIndex={-1}>Data display</h3>
      <div className="bones-guide-table" role="region" aria-labelledby="bones-guide-data-display" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Entry</th>
              <th scope="col">Specification</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Data Badge</td>
              <td>6 rarities · common → unique</td>
            </tr>
            <tr>
              <td>Circle Icon</td>
              <td>4 sizes · tinted disc · icon slot</td>
            </tr>
            <tr>
              <td>Stat Card</td>
              <td>value + label · number-only variant</td>
            </tr>
            <tr>
              <td>Data Table</td>
              <td>title + count · view switch · sort chip · search · artwork rows · 3 states</td>
            </tr>
            <tr>
              <td>Empty State</td>
              <td>skull + jaw · message · detail · one action · Jaw=Shut | Open</td>
            </tr>
            <tr>
              <td>Linear Progress</td>
              <td>4 colors · determinate</td>
            </tr>
            <tr>
              <td>Status Banner</td>
              <td>warning / success / info · inline notice</td>
            </tr>
            <tr>
              <td>Tooltip</td>
              <td>hover label · 4 placements</td>
            </tr>
            <tr>
              <td>Link Preview</td>
              <td>Kind=Reader | Wiki | External · the card under a hovered wiki link</td>
            </tr>
            <tr>
              <td>Cite Mark</td>
              <td>Kind=Page | Note · [79–80] and [a], the wiki's inline marks</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p><strong>Links</strong></p>
      <ul>
        <li><a href="https://neverdie.design/components/data-badge" target="_blank" rel="noopener noreferrer">Data Badge docs</a></li>
        <li><a href="https://neverdie.design/components/circle-icon" target="_blank" rel="noopener noreferrer">Circle Icon docs</a></li>
        <li><a href="https://neverdie.design/components/stat-card" target="_blank" rel="noopener noreferrer">Stat Card docs</a></li>
        <li><a href="https://neverdie.design/components/data-table" target="_blank" rel="noopener noreferrer">Data Table docs</a></li>
        <li><a href="https://neverdie.design/components/empty-state" target="_blank" rel="noopener noreferrer">Empty State docs</a></li>
        <li><a href="https://neverdie.design/components/linear-progress" target="_blank" rel="noopener noreferrer">Linear Progress docs</a></li>
        <li><a href="https://neverdie.design/components/status-banner" target="_blank" rel="noopener noreferrer">Status Banner docs</a></li>
        <li><a href="https://neverdie.design/components/tooltip" target="_blank" rel="noopener noreferrer">Tooltip docs</a></li>
        <li><a href="https://neverdie.design/components/link-preview" target="_blank" rel="noopener noreferrer">Link Preview docs</a></li>
        <li><a href="https://neverdie.design/components/cite-mark" target="_blank" rel="noopener noreferrer">Cite Mark docs</a></li>
      </ul>
      <h3 id="bones-guide-play" tabIndex={-1}>Play</h3>
      <div className="bones-guide-table" role="region" aria-labelledby="bones-guide-play" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Entry</th>
              <th scope="col">Specification</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Game Dialogue</td>
              <td>retired · cinematic bar · short / long</td>
            </tr>
            <tr>
              <td>Game UI</td>
              <td>d6 · bills · beat chips · table buttons · marquee</td>
            </tr>
            <tr>
              <td>NPC Dialog</td>
              <td>retired · mission modal · portrait + quote</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p><strong>Links</strong></p>
      <ul>
        <li><a href={kitUrl} target="_blank" rel="noopener noreferrer">Game Dialogue in the kit</a></li>
        <li><a href="https://neverdie.design/components/game-ui" target="_blank" rel="noopener noreferrer">Game UI docs</a></li>
        <li><a href={kitUrl} target="_blank" rel="noopener noreferrer">NPC Dialog in the kit</a></li>
      </ul>
      <h3 id="bones-guide-raw-assets" tabIndex={-1}>Raw assets</h3>
      <div className="bones-guide-table" role="region" aria-labelledby="bones-guide-raw-assets" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Entry</th>
              <th scope="col">Specification</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Icons</td>
              <td>mui icon set (295) · raw</td>
            </tr>
            <tr>
              <td>Logo</td>
              <td>wordmark (12) · skull (9) · HERO CORP lockup (12) · raw</td>
            </tr>
            <tr>
              <td>Item Sprites / Pickups</td>
              <td>currencies · health · keys · maps · materials · raw</td>
            </tr>
            <tr>
              <td>Item Sprites / Items</td>
              <td>consumables · gear · journals · relics · chests · raw</td>
            </tr>
            <tr>
              <td>Item Sprites / Weapons</td>
              <td>weapon sprites · raw</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p><strong>Links</strong></p>
      <ul>
        <li><a href="https://neverdie.design/assets/icons" target="_blank" rel="noopener noreferrer">Icons docs</a></li>
        <li><a href="https://neverdie.design/assets/logo" target="_blank" rel="noopener noreferrer">Logo docs</a></li>
        <li><a href={kitUrl} target="_blank" rel="noopener noreferrer">Item Sprites / Pickups in the kit</a></li>
        <li><a href={kitUrl} target="_blank" rel="noopener noreferrer">Item Sprites / Items in the kit</a></li>
        <li><a href={kitUrl} target="_blank" rel="noopener noreferrer">Item Sprites / Weapons in the kit</a></li>
      </ul>
    </>
  );
}
