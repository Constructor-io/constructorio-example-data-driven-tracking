/* eslint-disable react/react-in-jsx-scope */
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { CioPia } from '@constructor-io/constructorio-ui-pia';
import cioClient from '../../app/cioClient';
import { useCart } from '../../context/CartContext';

const AGENT_MODE = 'qna';
const AGENT_POSITION = 'pdp_below_description';
const AGENT_PAGE_TYPE = 'pdp';
const AGENT_INSTANCE_ID = 1;

function getItemPrice(item) {
  const prices = [item.salePrice, item.price].filter(
    (p) => typeof p === 'number',
  );
  return prices.length ? Math.min(...prices) : undefined;
}

function toCartProduct(item) {
  return {
    value: item.name,
    data: {
      id: item.id,
      variation_id: item.variationId,
      image_url: item.imageUrl,
      price: getItemPrice(item),
    },
  };
}

function QuestionChip({ question, onClick, disabled }) {
  return (
    <button
      type="button"
      data-cnstrc-ai-agent-query
      disabled={disabled}
      onClick={() => onClick(question.value)}
      className="text-left text-sm px-3 py-1.5 rounded-full border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50"
    >
      {question.value}
    </button>
  );
}

function AnswerItem({ item }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const price = getItemPrice(item);

  return (
    <div
      className="w-36 shrink-0 border border-gray-200 rounded-lg p-2 bg-white"
      data-cnstrc-item-id={item.id}
      data-cnstrc-item-name={item.name}
      data-cnstrc-item-variation-id={item.variationId}
      data-cnstrc-item-price={price}
    >
      <Link to={`/product/${encodeURIComponent(item.id)}`} className="block">
        <div className="aspect-square bg-gray-100 rounded overflow-hidden mb-2">
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-contain"
            />
          )}
        </div>
        <p className="text-xs font-medium text-gray-900 line-clamp-2">
          {item.name}
        </p>
        {price !== undefined && (
          <p className="text-xs text-gray-600 mt-1">${price.toFixed(2)}</p>
        )}
      </Link>
      <button
        type="button"
        data-cnstrc-btn="add_to_cart"
        onClick={() => {
          addToCart(toCartProduct(item));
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

function Feedback() {
  const [given, setGiven] = useState(null);

  if (given) {
    return <p className="text-xs text-gray-500">Thanks for the feedback.</p>;
  }

  return (
    <div className="flex items-center gap-2 text-xs text-gray-500">
      <span>Was this helpful?</span>
      <button
        type="button"
        data-cnstrc-ai-agent-feedback="1"
        aria-label="Helpful"
        onClick={() => setGiven('1')}
        className="px-2 py-1 rounded hover:bg-gray-100"
      >
        👍
      </button>
      <button
        type="button"
        data-cnstrc-ai-agent-feedback="-1"
        aria-label="Not helpful"
        onClick={() => setGiven('-1')}
        className="px-2 py-1 rounded hover:bg-gray-100"
      >
        👎
      </button>
    </div>
  );
}

function PiaWidget({
  items,
  isLoading,
  error,
  currentAnswer,
  currentQuestion,
  displayedQuestions,
  handleSubmitQuestion,
  handleQuestionClick,
  handleInputFocus,
  lastAnswer,
}) {
  const [input, setInput] = useState('');

  const onSubmit = (e) => {
    e.preventDefault();
    const question = input.trim();
    if (!question || isLoading) return;
    handleSubmitQuestion(question);
    setInput('');
  };

  // Only use the result id once it belongs to the answer on screen.
  const resultId =
    lastAnswer && lastAnswer.answer === currentAnswer
      ? lastAnswer.qnaResultId
      : undefined;
  const hasAnswer = !isLoading && !error && Boolean(currentAnswer);

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-gray-900">
        Any questions about this product?
      </h3>

      {!hasAnswer && !isLoading && displayedQuestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {displayedQuestions.map((q) => (
            <QuestionChip
              key={q.value}
              question={q}
              onClick={handleQuestionClick}
            />
          ))}
        </div>
      )}

      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          type="text"
          data-cnstrc-ai-agent-input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={handleInputFocus}
          disabled={isLoading}
          placeholder="Ask about this product..."
          aria-label="Ask about this product"
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-gray-50"
        />
        <button
          type="submit"
          data-cnstrc-ai-agent-submit-btn
          disabled={isLoading || !input.trim()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg"
        >
          Ask
        </button>
      </form>

      {isLoading && (
        <div className="space-y-2 animate-pulse" aria-hidden="true">
          <div className="h-3 bg-gray-200 rounded w-full" />
          <div className="h-3 bg-gray-200 rounded w-5/6" />
          <div className="h-3 bg-gray-200 rounded w-2/3" />
        </div>
      )}

      {!isLoading && error && (
        <p className="text-sm text-red-600">
          Sorry, something went wrong. Please try again.
        </p>
      )}

      {hasAnswer && (
        <div
          className="space-y-3 rounded-lg bg-gray-50 p-4"
          data-cnstrc-ai-agent-answer
          data-cnstrc-ai-agent-result-id={resultId}
          data-cnstrc-ai-agent-answer-query={currentQuestion}
        >
          <p className="text-xs font-semibold text-gray-500">
            {currentQuestion}
          </p>
          <p
            className="text-sm text-gray-800 whitespace-pre-line"
            data-cnstrc-ai-agent-answer-text
          >
            {currentAnswer}
          </p>

          {items && items.length > 0 && (
            <div
              className="flex gap-3 overflow-x-auto pb-1"
              data-cnstrc-ai-agent-item-group
            >
              {items.map((item) => (
                <AnswerItem key={item.id} item={item} />
              ))}
            </div>
          )}

          {displayedQuestions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {displayedQuestions.map((q) => (
                <QuestionChip
                  key={q.value}
                  question={q}
                  onClick={handleQuestionClick}
                />
              ))}
            </div>
          )}

          <Feedback key={resultId} />
        </div>
      )}
    </div>
  );
}

function ProductInsightsAgent({ itemId, itemName, variationId }) {
  const [lastAnswer, setLastAnswer] = useState(null);
  const onAnswer = useCallback((history) => {
    setLastAnswer(history[history.length - 1] || null);
  }, []);

  return (
    <div
      className="border border-gray-200 rounded-xl p-5"
      data-cnstrc-ai-agent
      data-cnstrc-ai-agent-mode={AGENT_MODE}
      data-cnstrc-ai-agent-position={AGENT_POSITION}
      data-cnstrc-ai-agent-page-type={AGENT_PAGE_TYPE}
      data-cnstrc-ai-agent-instance-id={AGENT_INSTANCE_ID}
    >
      <CioPia
        apiKey={cioClient.options.apiKey}
        cioClient={cioClient}
        itemId={itemId}
        itemName={itemName}
        variationId={variationId}
        callbacks={{ onAnswer }}
      >
        {(renderProps) => (
          <PiaWidget {...renderProps} lastAnswer={lastAnswer} />
        )}
      </CioPia>
    </div>
  );
}

export default ProductInsightsAgent;
