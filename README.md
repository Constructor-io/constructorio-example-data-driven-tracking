# Constructor Data Driven Tracking Example

[![MIT licensed](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/Constructor-io/constructorio-example-data-driven-tracking/blob/master/LICENSE)

A React reference storefront that demonstrates how to surface [Constructor](https://constructor.com/) behavioral tracking through **data-driven events** — the declarative `data-cnstrc-*` HTML attributes that let Constructor automatically capture user behavior without hand-wiring tracker calls.

![Data driven tracking example screenshot](assets/constructor-data-driven-tracking-example-screenshot.png)

[Constructor](https://constructor.com/) provides search as a service that optimizes results using artificial intelligence (including natural language processing, re-ranking to optimize for conversions, and user personalization). High-quality behavioral data is what powers that optimization, so getting tracking right is one of the most important parts of any integration.

This project exists to show, in real working code, **how a customer surfaces those attributes** across a complete shopping flow. The primary reference is the official guide:

> **[Data-Driven Event Tracking →](https://docs.constructor.com/docs/integrating-with-constructor-behavioral-tracking-data-driven-event-tracking)**

A live version of this application can be found on [Github Pages](https://constructor-io.github.io/constructorio-example-data-driven-tracking/).

## What is data-driven event tracking?

Instead of manually calling the tracker for every click, view, and conversion, you annotate your markup with `data-cnstrc-*` attributes. Constructor's tracking then reads the DOM and fires the correct behavioral events automatically. The model is hierarchical:

- **Container attributes** mark a region of the page (a search results grid, a browse listing, a recommendation pod).
- **Item attributes** mark each product inside a container and carry its identity (id, name, variation, price).
- **Action attributes** mark interactive elements (add-to-cart / add-to-wishlist buttons, the search form).

Get the nesting right and the events follow. This repo is a worked example of that nesting.

## Tracking surfaces in this example

Each Constructor surface is implemented as its own component so you can read the attributes in isolation.

| Surface | Container attribute | Key item / action attributes | Source |
| --- | --- | --- | --- |
| Search results | `data-cnstrc-search` | `data-cnstrc-search-term`, `data-cnstrc-result-id`, `data-cnstrc-num-results`, `data-cnstrc-result-page` | `src/components/Search/Search.jsx` |
| Zero-result search | `data-cnstrc-search` + `data-cnstrc-zero-result` | `data-cnstrc-search-term`, `data-cnstrc-num-results="0"` | `src/components/Search/Search.jsx` |
| Browse listing | `data-cnstrc-browse` | `data-cnstrc-result-id`, `data-cnstrc-filter-name`, `data-cnstrc-filter-value` | `src/components/Browse/index.jsx` |
| Autocomplete | `data-cnstrc-search-form` / `data-cnstrc-autosuggest` | `data-cnstrc-search-input`, `data-cnstrc-search-submit-btn`, `data-cnstrc-item-name` | `src/components/AutocompleteSearch/index.jsx` |
| Recommendations | `data-cnstrc-recommendations` | `data-cnstrc-recommendations-pod-id`, `data-cnstrc-result-id`, `data-cnstrc-strategy-id` | `src/components/Recommendations/` |
| Product card (item) | — | `data-cnstrc-item-id`, `data-cnstrc-item-name`, `data-cnstrc-item-variation-id`, `data-cnstrc-item-price` | `src/components/ProductCard.jsx` |
| Product detail page | `data-cnstrc-product-detail` | `data-cnstrc-item-id`, `data-cnstrc-item-name`, `data-cnstrc-item-variation-id`, `data-cnstrc-item-price` | `src/components/ProductPage/index.jsx` |
| Product Insights Agent (PDP Q&A) | `data-cnstrc-ai-agent` | `data-cnstrc-ai-agent-mode`, `-position`, `-page-type`, `-instance-id`, `data-cnstrc-ai-agent-query`, `data-cnstrc-ai-agent-input`, `data-cnstrc-ai-agent-answer`, `data-cnstrc-ai-agent-result-id`, `data-cnstrc-ai-agent-item-group`, `data-cnstrc-ai-agent-feedback` | `src/components/ProductInsightsAgent/index.jsx` |
| AI Shopping Agent (chat) | `data-cnstrc-ai-agent` + launcher `data-cnstrc-ai-agent-button` | same placement attributes, `data-cnstrc-ai-agent-answer`, `data-cnstrc-ai-agent-item-group`, `data-cnstrc-ai-agent-item-group-title`, `data-cnstrc-ai-agent-query` (welcome and refinement chips) | `src/components/ShoppingAssistant/index.jsx` |
| Add to cart / wishlist | — | `data-cnstrc-btn="add_to_cart"`, `data-cnstrc-btn="add_to_wishlist"` | `ProductCard.jsx`, `ProductPage/index.jsx` |

## Attribute patterns by example

### Search results (container + items)

A search container declares the query context; each product card inside it carries its own identity. Constructor pairs the two to attribute clicks and conversions back to the search.

```jsx
// src/components/Search/Search.jsx
<Results
  resultData={{
    'data-cnstrc-search': '',
    'data-cnstrc-search-term': searchTerm,
    'data-cnstrc-result-id': resultId,
    'data-cnstrc-result-page': page,
  }}
/>
```

```jsx
// src/components/ProductCard.jsx — one item inside the container
<div
  data-cnstrc-item-id={product.data.id}
  data-cnstrc-item-name={product.value}
  data-cnstrc-item-variation-id={product.data?.variation_id}
  data-cnstrc-item-price={price}
>
```

### Zero-result searches

Zero-result views are tracked too, so you can measure and recover failed queries.

```jsx
// src/components/Search/Search.jsx
<div
  data-cnstrc-search
  data-cnstrc-zero-result
  data-cnstrc-search-term={searchTerm}
  data-cnstrc-num-results="0"
/>
```

### Recommendation pods

Recommendation containers add a pod id and strategy id so events are attributed to the right recommendation model.

```jsx
// src/components/Recommendations/RecommendationsResults.jsx
<div
  data-cnstrc-recommendations
  data-cnstrc-recommendations-pod-id={dataAttributes.dataCnstrcPodId}
  data-cnstrc-num-results={dataAttributes.dataCnstrcNumResults}
  data-cnstrc-result-id={dataAttributes.dataCnstrcResultId}
>
```

Items inside a recommendation pod mark themselves as recommendation items:

```jsx
// src/components/Recommendations/RecommendationCard.jsx
<div
  data-cnstrc-item="recommendation"
  data-cnstrc-item-id={product.data.id}
  data-cnstrc-strategy-id={product.strategy?.id}
>
```

### AI agents: Product Insights Agent on the product page

The product page embeds the [Product Insights Agent](https://github.com/Constructor-io/constructorio-ui-pia) (`@constructor-io/constructorio-ui-pia`), annotated with the unified AI agent attributes (`data-cnstrc-ai-agent-*`). One set of attributes covers every agent type; `mode`, position and page type tell Constructor which experience the shopper saw.

PIA fetches the suggested questions and answers. Its `children` render prop hands over the state, and the example renders its own markup so each element carries its attribute. The result id is not in the render props, so it is read from the `onAnswer` callback.

```jsx
// src/components/ProductInsightsAgent/index.jsx — nested inside [data-cnstrc-product-detail]
<div
  data-cnstrc-ai-agent
  data-cnstrc-ai-agent-mode="qna"
  data-cnstrc-ai-agent-position="pdp_below_description"
  data-cnstrc-ai-agent-page-type="pdp"
  data-cnstrc-ai-agent-instance-id={1}
>
  <button data-cnstrc-ai-agent-query>Is this shirt wrinkle resistant?</button>
  <input data-cnstrc-ai-agent-input />
  <button data-cnstrc-ai-agent-submit-btn>Ask</button>

  <div
    data-cnstrc-ai-agent-answer
    data-cnstrc-ai-agent-result-id={qnaResultId}
    data-cnstrc-ai-agent-answer-query={currentQuestion}
  >
    <p data-cnstrc-ai-agent-answer-text>{currentAnswer}</p>
    <div data-cnstrc-ai-agent-item-group>
      <div data-cnstrc-item-id={item.id} data-cnstrc-item-name={item.name} data-cnstrc-item-price={price}>
        <button data-cnstrc-btn="add_to_cart">Add to Cart</button>
      </div>
    </div>
    {/* Chips inside the answer are its follow-up queries */}
    <button data-cnstrc-ai-agent-query>What sizes are available?</button>
    <button data-cnstrc-ai-agent-feedback="1">👍</button>
    <button data-cnstrc-ai-agent-feedback="-1">👎</button>
  </div>
</div>
```

The product of the page is read from the nearest `[data-cnstrc-product-detail]`, so it is not repeated on the agent container. The widget is given the app's own client, which does not send tracking events, so the beacon reading these attributes is the only source of agent events.

> The unified AI agent attributes are new. Until the beacon supports them they are rendered but not yet tracked. The feedback score values (`1` / `-1`) and the `instance-id` rule are still proposals.

### AI agents: Shopping Assistant chat from the header

The header has an "Ask our assistant" button that opens the [AI Shopping Agent](https://github.com/Constructor-io/constructorio-ui-asa) (`@constructor-io/constructorio-ui-asa`) in a side panel. The answers stream from the agent. The example renders its own markup from the library's `useAsaResults` hook, with the same unified attributes as the product Q&A widget. Each answer can carry several titled product groups, one per `item_results` event, and each gets its own item group.

```jsx
// src/components/ShoppingAssistant/index.jsx
<button
  data-cnstrc-ai-agent-button
  data-cnstrc-ai-agent-mode="chat"
  data-cnstrc-ai-agent-position="header"
  data-cnstrc-ai-agent-page-type={pageType} // home, plp, pdp or cart, from the route
  data-cnstrc-ai-agent-instance-id={1}
>
  Ask our assistant
</button>

<div data-cnstrc-ai-agent /* same values as the button */>
  <div
    data-cnstrc-ai-agent-answer
    data-cnstrc-ai-agent-result-id={message.intentResultId}
    data-cnstrc-ai-agent-answer-query={shopperQuery}
  >
    <div data-cnstrc-ai-agent-answer-text>…</div>
    <div data-cnstrc-ai-agent-item-group data-cnstrc-ai-agent-item-group-title="Floral Elegance">
      <div data-cnstrc-item-id={product.id} data-cnstrc-item-name={product.name}>…</div>
    </div>
    {/* Refinement options are the answer's follow-up queries */}
    <button data-cnstrc-ai-agent-query>Patterned</button>
  </div>
</div>
```

The launcher and the panel are hidden on pages with no page type in the contract (wishlist, checkout, info pages). The library is given the app's own client, so, as with the product Q&A widget, it sends no tracking events of its own.

### Conversion actions

Buttons declare the conversion they represent.

```jsx
// src/components/ProductPage/index.jsx
<button data-cnstrc-btn="add_to_cart">Add to cart</button>
<button data-cnstrc-btn="add_to_wishlist">Add to wishlist</button>
```

## The tracking overlay (developer aid)

The app ships a `CnstrcHighlighter` overlay (`src/components/CnstrcHighlighter.jsx`) that scans the live DOM for every `data-cnstrc-*` attribute and draws labeled highlight boxes over the matching elements. Toggle it while browsing to **visually confirm** which containers, items, and actions are being tracked and how they nest. It is a debugging aid for this example, not part of a Constructor integration.

## Getting started

Install dependencies via `npm`:

```bash
npm install
```

Start the development server:

```bash
npm run start
```

When running, the application is available at http://localhost:3000/.

## Available commands

```bash
npm run start   # start the development server on localhost:3000
npm run build   # produce a production build in ./build
npm run test    # run the test suite
npm run deploy  # publish ./build to Github Pages
```

## Built with

- [React 18](https://react.dev/) with [React Router 6](https://reactrouter.com/)
- [@constructor-io/constructorio-client-javascript](https://github.com/Constructor-io/constructorio-client-javascript) — search, browse, autocomplete, recommendations, and tracking
- [@constructor-io/constructorio-ui-asa](https://github.com/Constructor-io/constructorio-ui-asa) — AI Shopping Agent (chat)
- [@constructor-io/constructorio-ui-pia](https://github.com/Constructor-io/constructorio-ui-pia) — Product Insights Agent (product Q&A)
- [@constructor-io/constructorio-ui-autocomplete](https://github.com/Constructor-io/constructorio-ui-autocomplete) — autocomplete UI
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [Webpack](https://webpack.js.org/) build tooling (Create React App based)

## Further resources

- [Data-driven event tracking guide](https://docs.constructor.com/docs/integrating-with-constructor-behavioral-tracking-data-driven-event-tracking) — the primary reference this example illustrates
- [Constructor documentation](https://docs.constructor.com/)
- [JavaScript client documentation](https://constructor-io.github.io/constructorio-client-javascript/index.html)
