/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  CioAsaProvider,
  normalizeItemToProduct,
  renderMarkdown,
  useAsaResults,
} from '@constructor-io/constructorio-ui-asa';
import cioClient from '../../app/cioClient';
import { useCart } from '../../context/CartContext';

const AGENT_DOMAIN = 'explorer';

const AGENT_MODE = 'chat';
const AGENT_POSITION = 'header';
const AGENT_INSTANCE_ID = 1;

const WELCOME_SUGGESTIONS = [
  'Help me pick a shirt for a summer wedding',
  'What should I wear to a business casual office?',
  'Gift ideas under $100',
];

function getPageType(pathname) {
  if (pathname === '/') return 'home';
  if (pathname.startsWith('/search') || pathname.startsWith('/browse'))
    return 'plp';
  if (pathname.startsWith('/product/')) return 'pdp';
  if (pathname.startsWith('/cart')) return 'cart';
  return null;
}

function agentAttributes(pageType) {
  return {
    'data-cnstrc-ai-agent-mode': AGENT_MODE,
    'data-cnstrc-ai-agent-position': AGENT_POSITION,
    'data-cnstrc-ai-agent-page-type': pageType,
    'data-cnstrc-ai-agent-instance-id': AGENT_INSTANCE_ID,
  };
}

function toNumber(value) {
  const n = typeof value === 'string' ? parseFloat(value) : value;
  return Number.isFinite(n) ? n : undefined;
}

function getItemPrice(product) {
  const prices = [toNumber(product.salePrice), toNumber(product.price)].filter(
    (p) => p !== undefined,
  );
  return prices.length ? Math.min(...prices) : undefined;
}

function toCartProduct(product) {
  return {
    value: product.name,
    data: {
      id: product.id,
      variation_id: product.variationId,
      image_url: product.imageUrl,
      price: getItemPrice(product),
    },
  };
}

function QueryChip({ value, onClick, disabled }) {
  return (
    <button
      type="button"
      data-cnstrc-ai-agent-query
      disabled={disabled}
      onClick={() => onClick(value)}
      className="text-left text-sm px-3 py-1.5 rounded-full border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50"
    >
      {value}
    </button>
  );
}

function GroupItem({ product }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const price = getItemPrice(product);

  return (
    <div
      className="w-32 shrink-0 border border-gray-200 rounded-lg p-2 bg-white"
      data-cnstrc-item-id={product.id}
      data-cnstrc-item-name={product.name}
      data-cnstrc-item-variation-id={product.variationId}
      data-cnstrc-item-price={price}
    >
      <Link to={`/product/${encodeURIComponent(product.id)}`} className="block">
        <div className="aspect-square bg-gray-100 rounded overflow-hidden mb-2">
          {product.imageUrl && (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-contain"
            />
          )}
        </div>
        <p className="text-xs font-medium text-gray-900 line-clamp-2">
          {product.name}
        </p>
        {price !== undefined && (
          <p className="text-xs text-gray-600 mt-1">${price.toFixed(2)}</p>
        )}
      </Link>
      <button
        type="button"
        data-cnstrc-btn="add_to_cart"
        onClick={() => {
          addToCart(toCartProduct(product));
          setAdded(true);
          setTimeout(() => setAdded(false), 2000);
        }}
        className={`mt-2 w-full text-xs font-semibold py-1.5 rounded ${
          added
            ? 'bg-green-600 text-white'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
      >
        {added ? '✓ Added' : 'Add to Cart'}
      </button>
    </div>
  );
}

function ItemGroup({ group }) {
  const products = group.products || group.searchResults.map((item) => normalizeItemToProduct(item));
  const title = group.group?.display_name;
  const term = group.group?.data?.request?.term;
  if (!products.length) return null;

  return (
    <div
      data-cnstrc-ai-agent-item-group
      data-cnstrc-ai-agent-item-group-title={title || undefined}
    >
      <div className="flex items-baseline justify-between mb-2">
        {title && (
          <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
        )}
        {term && (
          <Link
            to={`/search?q=${encodeURIComponent(term)}`}
            className="text-xs text-blue-600 hover:text-blue-800"
          >
            View more
          </Link>
        )}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {products.map((product) => (
          <GroupItem key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}

function Answer({ message, query, isLatest, isStreaming, onQueryClick }) {
  const isPending = message.status === 'loading' && !message.text;

  return (
    <div
      className="space-y-3"
      data-cnstrc-ai-agent-answer
      data-cnstrc-ai-agent-result-id={message.intentResultId}
      data-cnstrc-ai-agent-answer-query={query}
    >
      {isPending && (
        <p className="text-sm text-gray-400 animate-pulse">Thinking…</p>
      )}
      {message.status === 'error' && (
        <p className="text-sm text-red-600">
          Sorry, something went wrong. Please try again.
        </p>
      )}
      {message.text && (
        <div
          className="text-sm text-gray-800 space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
          data-cnstrc-ai-agent-answer-text
          // renderMarkdown sanitizes with DOMPurify.
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: renderMarkdown(message.text) }}
        />
      )}

      {(message.groups || []).map((group, i) => (
        <ItemGroup
          // eslint-disable-next-line react/no-array-index-key
          key={group.searchResultId || i}
          group={group}
        />
      ))}

      {isLatest && message.refinement?.options?.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-gray-700">{message.refinement.question}</p>
          <div className="flex flex-wrap gap-2">
            {message.refinement.options.map((option) => (
              <QueryChip
                key={option}
                value={option}
                disabled={isStreaming}
                onClick={onQueryClick}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ChatPanel({ pageType, onClose }) {
  const { messages, sendMessage, isStreaming } = useAsaResults();
  const [input, setInput] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const onSubmit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isStreaming) return;
    sendMessage(text, 'input');
    setInput('');
  };

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 w-full sm:w-[440px] bg-white shadow-2xl flex flex-col"
      role="dialog"
      aria-label="Shopping assistant"
      data-cnstrc-ai-agent
      {...agentAttributes(pageType)}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h2 className="font-semibold text-gray-900">Shopping assistant</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close shopping assistant"
          className="p-1 text-gray-500 hover:text-gray-900"
        >
          ✕
        </button>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-gray-700">
              Hi! Tell me what you&apos;re shopping for.
            </p>
            <div className="flex flex-wrap gap-2">
              {WELCOME_SUGGESTIONS.map((suggestion) => (
                <QueryChip
                  key={suggestion}
                  value={suggestion}
                  onClick={(value) => sendMessage(value, 'suggestion')}
                />
              ))}
            </div>
          </div>
        )}

        {messages.map((message, i) => {
          if (message.role === 'user') {
            return (
              <div key={message.id} className="flex justify-end">
                <p className="max-w-[80%] text-sm bg-blue-600 text-white rounded-2xl rounded-br-sm px-3 py-2">
                  {message.text}
                </p>
              </div>
            );
          }
          const query = messages[i - 1]?.role === 'user' ? messages[i - 1].text : undefined;
          return (
            <Answer
              key={message.id}
              message={message}
              query={query}
              isLatest={i === messages.length - 1}
              isStreaming={isStreaming}
              onQueryClick={(value) => sendMessage(value, 'refinement')}
            />
          );
        })}
      </div>

      <form onSubmit={onSubmit} className="flex gap-2 p-3 border-t">
        <input
          type="text"
          data-cnstrc-ai-agent-input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything..."
          aria-label="Message the shopping assistant"
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="submit"
          data-cnstrc-ai-agent-submit-btn
          disabled={isStreaming || !input.trim()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg"
        >
          Send
        </button>
      </form>
    </div>
  );
}

function ShoppingAssistant() {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const pageType = getPageType(pathname);

  if (!pageType) return null;

  return (
    <CioAsaProvider
      cioClient={cioClient}
      staticRequestConfigs={{ domain: AGENT_DOMAIN, pageContext: { pageType } }}
    >
      <button
        type="button"
        data-cnstrc-ai-agent-button
        {...agentAttributes(pageType)}
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 whitespace-nowrap"
      >
        <span aria-hidden="true">✨</span>
        Ask our assistant
      </button>
      <div hidden={!isOpen}>
        <ChatPanel pageType={pageType} onClose={() => setIsOpen(false)} />
      </div>
    </CioAsaProvider>
  );
}

export default ShoppingAssistant;
