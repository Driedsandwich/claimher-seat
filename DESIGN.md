# ClaimHer Seat — design record

## Requirements

1. The student is a high-school girl applying as a prospective first-generation college student or from an immigrant family. The first-time reviewer is an English-speaking judge.
2. An everyday responsibility can provide evidence for a scholarship criterion, and the student can see exactly which words support it.
3. The opening should lead with the headline, the fictional-example button, and a quote flowing into a criterion.
4. Try the fictional example, then inspect the complete map and teacher handout.

## Naming

The student's work is to tell a story, identify evidence, draft an essay, ask a teacher and apply for a scholarship. Avoid associations with automatic essay writing, a guaranteed award, a list of vacancies, or charity.

| Form | Candidate | Light web check |
| --- | --- | --- |
| Invitation and metaphor | ClaimHer Seat | Exact phrase plus app and scholarship terms surfaced no same-name scholarship writing app in the results reviewed. |
| Descriptive | Everyday Evidence | Same name is used by a paper planner. [Everyday Evidence](https://everyday-evidence.com/) |
| Descriptive | Story to Scholarship | No same-name app surfaced in the reviewed results. The phrase is broad and could suggest funding directly follows the tool. |
| Coined compound | SeatStory | An app domain and an events brand surfaced. [Search listing for Seatstory.app](https://seatstory.app.cutestat.com/) |
| Coined compound | DraftBridge | The name is already used for writing software. [Draftbridge](https://writerslogic.com/draftbridge/) |
| Metaphor | Paper Steps | No same-name scholarship drafting app surfaced in the reviewed results. The phrase could suggest a paper planner. |
| Metaphor | Proof in Practice | No same-name scholarship writing app surfaced in the reviewed results. “Proof” sounds stronger than the app's suggested matches. |

**Chosen** · ClaimHer Seat keeps the proposed English title and evokes the student's place in higher education.

## Layout studies

[mocks/01-wireframes.png](mocks/01-wireframes.png) was generated in grayscale to focus the comparison on information order.

| Option | Screen, focal point and controls | Refinement |
| --- | --- | --- |
| A · Open page with a workspace | Wide left copy and a right before-and-after panel. The sample starts below the headline. The workflow below is a single row of three sections. | One large serif level for the main idea, one action row, and two compact paper cards. Removed navigation, secondary explanations, and repeated calls to action before building. |
| B · Interview workspace | A narrow control sidebar, centered questions and a notes drawer. The prompt stream is the focal point and the sample starts from the sidebar. | Increased space between questions and used card boundaries to establish rhythm. Dropped extra page sections and used a compact composer. |

**Chosen** · A shows the original words and the criterion in the judge's first view, with the fictional example directly beside that change.

## Color studies

[mocks/02-palettes.png](mocks/02-palettes.png) compares the same components with different palettes. Contrast ratios use the specified hex colors.

| Option | Meaning, audience and judging | Hue, tone, contrast and refinement |
| --- | --- | --- |
| Ink & butter | Suggests a sheet of paper and a highlighted note. The criterion reads as an annotation in a screen share. | Near-black plum on warm paper 15.27:1, white on purple 8.71:1, ink on butter 13.15:1. The warm criterion also has a heading and arrow, so hue is one of several cues. Kept one accent and removed decorative surfaces inside each paper card. |
| Pine & pearl | Suggests a calm, reflective workbook. Suitable if the interview is the first interaction. | Cool-green near-black on cool pearl 11.76:1, white on pine 8.25:1, pine ink on light lilac 9.04:1. Used pale surfaces to continue the quote-to-criterion grouping. Removed multicolor status ribbons. |
| Cobalt & oat | Suggests a school resource or application form. A familiar blue action would read quickly in a remote judging call. | Navy on oat 13.62:1, white on cobalt 8.00:1, navy on powder blue 11.91:1. Used a strong dark control and a lighter result surface. Dropped sheet shadows and used a thin rule. |

**Chosen** · Ink & butter. The yellow is specific to the quoted-evidence transformation, while purple carries actions and links. All statuses also have visible text.

## Implementation specification

Selected reference · [mocks/03-selected.png](mocks/03-selected.png)

| Role | Specification |
| --- | --- |
| Colors | Paper `#F6F7F9`, white card `#FFFFFF`, ink `#221A32`, secondary text `#5E546A`, action `#573799`, lavender `#EBE4F4`, butter `#F6E59A`, dividers `#D8CFE0`, input outlines `#92839C`. |
| Type | Georgia or Times New Roman for editorial headings and the hero quotation. System sans for controls, labels, and body. Desktop display 58–91 px, section 36–53 px, panel 26 px, body 14–19 px, supporting text 11–13 px. Title sentence case. Italic emphasis only in the main headline and quote. |
| Grid and spacing | Centered frame up to 1280 px, desktop 56 px gutters at 1440 px, 16 px on mobile. Two hero columns, three workspace columns, two result columns. Workspace becomes two columns and then one. Screen sections have a thin rule, nested cards have 6–13 px radii, and controls use a visible focus ring. |
| Components | Utility header, sample-status pill, primary purple action, text link, offset stacked quote and criterion, bordered text fields, disclosure cards for criteria, answer IDs, and a print-only handout layout. Step numbers identify the work order. |
| Copy and feedback | State who the tool serves, the task, the privacy premise and the free starting action above the fold. Name each gap. Source references use the visible question number and sentence number. Changes clear stale output. |

## Screenshot comparison

| # | Reference versus browser | Disposition |
| --- | --- | --- |
| 1 | The early browser capture left the workspace controls below the first desktop capture and broke the headline before “to.” | Fixed. Tightened the hero's vertical spacing and copy, moved “to” to the first line at desktop widths, and recaptured the opening at 1440 × 950. [Desktop](screens/01-opening-desktop.png) |
| 2 | The selected mock uses slightly rotated sheets and a gradient-like lavender area. | Closed. Straight cards and solid surfaces keep text crisp around narrow wraps and make backgrounds predictable. [Desktop](screens/01-opening-desktop.png) |
| 3 | The mock shows a single story field and an explanatory callout next to the picker. | Closed. Three labeled answers, the editable brief itself, and the real map action take those spaces. [Workspace](screens/02-example-workspace.png) |
| 4 | The mock presents a passive effect in the hero and no result details. | Fixed. The example action updates the preview in place and adds a direct results link. The result shows quoted lines, IDs and gaps. [Results](screens/03-evidence-and-memo.png) |
| 5 | The selected mock gives no mobile view. | Closed. The same reading order becomes a single column. Verified at 390 px and checked for horizontal overflow at 320 px. [Mobile](screens/04-opening-mobile.png) |
| 6 | The first result screenshot showed the clipped skip link during a stitched capture and the essay panel stretched to the height of the match list. | Fixed. Tucked the unfocused link out of the capture and let the outline panel end with its own content. [Results](screens/03-evidence-and-memo.png) |

## Image generation

The three PNGs were made with the built-in image generation tool. They are design references. The real app uses HTML and CSS for the interface.

1. **Wireframe prompt.** “Create one single wide image showing two genuinely different grayscale web-app wireframe screenshots side by side, options A and B. This is a UI mockup study for the fictional scholarship evidence tool ClaimHer Seat, for teenage first-generation girls. Entirely grayscale white / black / gray with no hues. Each screenshot is a normal flat desktop website, crisp alignment, realistic HTML component look, no effects, no extra devices. A: an editorial page with slim utility header, giant left-aligned 2-line serif title 'You have more to write about.', brief body with primary 'Try a fictional example' below and a compact trust line. To the RIGHT of the hero, a tall medium gray panel 'From everyday to evidence' with two connected paper cards, a student's quote and a scholarship criterion. Directly below a full-width horizontal workspace row with three aligned sections, 'Scholarship', 'Your story', 'Evidence map'. B: a very different app-first interface, narrow left navigation that houses sample launch and status, central chat-like stream with 3 stacked prompts, right notes drawer and small title at top. Do not add any sample metrics, promotional numbers or brand logos. Clean typography and negative space. Two side by side wide views with a small gap, label 'A' and 'B' outside their screenshots. Make clearly distinguishable.”
2. **Palette prompt.** “Wide comparison design sheet for a scholarship writing web tool ClaimHer Seat. Show THREE equal panels left-to-right with captions outside them: 'Ink & butter', 'Pine & pearl', 'Cobalt & oat'. Each panel shows the SAME responsive web UI components at readable scale for palette selection: very light page, serif heading 'You have more to write about.', one broad high contrast dark action 'Try a fictional example', a before/after two-card quote-to-criterion group with an arrow, and a footer strip of five color swatches. Ink & butter has cool light gray paper #f6f7f9, near-black plum #221a32, accent deep purple #573799 and a vivid soft butter #f6e59a criterion card. Pine & pearl has pearl #f4f8f4, dark pine #18392f, pine button #225843, and pale lilac #ded7ee criterion card. Cobalt & oat has cool pale blue-gray #eef0f3, dark navy #182740, accessible cobalt #2347b3 button and a powder blue #dbe6fa criterion card. Flat intentional print-editorial typography, no gradients, no devices, use exact intended colors as closely as possible. Emphasize visible contrast for students and remote judging. Keep extraneous text out.”
3. **Selected reference prompt.** “A final polished single high fidelity desktop screenshot UI mockup for original fictional scholarship writing tool 'ClaimHer Seat'. 1440x1000 browser viewport composition. Flat print-editorial style, no devices or decorative illustrations. Page cool light gray #F6F7F9. Deep ink plum #221A32. Purple #573799 and warm butter yellow #F6E59A. Slim 72px header with left simple outlined geometric seat mark and ClaimHer Seat, right small pill 'Sample mode' with purple dot and 'Enable local AI' small outlined button. 64px page gutters. Spacious hero with 50/50 columns, left exactly two to three lines of 76px high-contrast classy serif 'You have more to write about.' with final phrase italic purple, a brief two-line sans subtitle describing first-generation girls and girls from immigrant families turning everyday responsibilities into scholarship evidence, purple rectangular button 'Try a fictional example' with arrow and ghost link 'Start your own', and small line 'Free to use · Your text stays on this device'. Right an approximately 500x355 lavender-tinted sheet with label 'FROM EVERYDAY TO EVIDENCE' at top, two stacked landscape paper strips inset with slight offset, first white labeled 'YOUR WORDS' with italic quote 'I translated school messages for my family.' and second butter yellow labeled 'SCHOLARSHIP CRITERION' with dark serif 'Communication' and a small thin down arrow connecting them. Small 'Fictional preview' tag to right of label. Under hero separated by thin lavender rule, large serif 'Build your draft' and short intro. Neutral white editorial workspace with three panels, thin border and no drop shadows: left '01 Scholarship' with selection, middle '02 Your story' showing one clear textarea and prompt, right '03 Evidence map' waiting for an action. Keep detailed craft but minimal readable text, enough spacing, no fake ratings or logo beyond the minimal seat icon.”
