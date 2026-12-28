import { useEffect, useRef, useState } from 'react';
import { appConfig } from '../../config/appConfig';
import type { Letter } from '../../content/letterContent';
import { playSoundCue } from '../../services/soundCues';

interface LetterSheetProps {
  /** Письмо для отображения. */
  letter: Letter;
  /** Метка времени начала открытия конверта (performance.now()) или null. */
  openAt: number | null;
  /** Активно ли письмо (показано сейчас); неактивные листы скрыты. */
  active: boolean;
}

/** Рисунки, разбросанные по листу (прокручиваются вместе с текстом). */
const PAPER_DRAWINGS = [
  { className: 'scene__letter-drawing--1', src: './letter-drawings/draw1_tl.jpg' },
  { className: 'scene__letter-drawing--2', src: './letter-drawings/draw2_tr.jpg' },
  { className: 'scene__letter-drawing--3', src: './letter-drawings/draw3_bl.jpg' },
  { className: 'scene__letter-drawing--4', src: './letter-drawings/draw4_br.jpg' },
] as const;

const CLOSING_DRAWING_SRC = './letter-drawings/draw5.jpg';

/**
 * Письмо второй сцены: вылетает из конверта слегка помятым (три сложенные
 * полосы-сгиба), последовательно раскладывается в воздухе и останавливается
 * в центре.
 *
 * Текст появляется двумя способами (letter.reveal):
 * - typewriter — печатается посимвольно (первое письмо); печать ставится на
 *   паузу, пока лист неактивен, и продолжается с того же места при возврате;
 * - fade — весь текст показывается сразу, лист быстро и плавно проявляется
 *   при перелистывании (второе письмо).
 *
 * Длинное письмо прокручивается свайпом вверх/вниз внутри карточки
 * (overflow на .scene__letter-face); при печати карточка автопрокручивается
 * к последнему напечатанному символу, если пользователь не прокрутил вручную.
 * Рисунки лежат за текстом (z-index ниже) и прокручиваются вместе с ним.
 */
export function LetterSheet({ letter, openAt, active }: LetterSheetProps) {
  const isTypewriter = letter.reveal === 'typewriter';
  const [typedLength, setTypedLength] = useState(0);
  const [typingStarted, setTypingStarted] = useState(false);
  const faceRef = useRef<HTMLDivElement | null>(null);
  const textWrapRef = useRef<HTMLDivElement | null>(null);
  const lastMaxScrollRef = useRef(0);

  const bodyText = `${letter.paragraphs.join('\n\n')}\n\n`;
  const closingText = [letter.signature, letter.postscript].filter(Boolean).join('\n\n');
  const fullText = bodyText + closingText;
  const closingIndex = bodyText.length;
  const isTypingComplete = typedLength >= fullText.length;

  // Посимвольная печать: стартует после паузы, пока лист активен.
  // При перелистывании на другое письмо таймер останавливается, а
  // набранный прогресс сохраняется до возвращения.
  useEffect(() => {
    if (!isTypewriter || !active || openAt === null || isTypingComplete) {
      return;
    }
    if (!typingStarted) {
      const delay = window.setTimeout(() => {
        setTypingStarted(true);
      }, appConfig.scene2.typingStartMs);
      return () => window.clearTimeout(delay);
    }
    playSoundCue('text-scratch');
    const timer = window.setInterval(() => {
      setTypedLength((current) => Math.min(fullText.length, current + 1));
    }, appConfig.scene2.typingCharMs);
    return () => window.clearInterval(timer);
  }, [isTypewriter, active, openAt, isTypingComplete, typingStarted, fullText.length]);

  // Автопрокрутка к печатаемому тексту, если пользователь не прокрутил вручную.
  useEffect(() => {
    if (!isTypewriter || !active) {
      return;
    }
    const el = faceRef.current;
    if (!el) return;
    const textWrap = textWrapRef.current;
    if (!textWrap) return;
    const textHeight = textWrap.offsetHeight;
    const maxScroll = Math.max(0, textHeight - el.clientHeight);
    // Ориентируемся на низ, достигнутый на предыдущем шаге печати: так
    // автопрокрутка не срывается, когда в конце появляется блок подписи
    // (он добавляет сразу больше 48px) или строка переносится целиком.
    const nearBottom = el.scrollTop >= lastMaxScrollRef.current - 48;
    if (nearBottom) {
      el.scrollTop = maxScroll;
    }
    lastMaxScrollRef.current = maxScroll;
  }, [typedLength, isTypewriter, active]);

  // Ограничение ручной прокрутки: нельзя прокрутить ниже напечатанного текста.
  useEffect(() => {
    const el = faceRef.current;
    if (!el) return;
    const clamp = () => {
      const textWrap = textWrapRef.current;
      if (!textWrap) return;
      const textHeight = textWrap.offsetHeight;
      const maxScroll = Math.max(0, textHeight - el.clientHeight);
      if (el.scrollTop > maxScroll) {
        el.scrollTop = maxScroll;
      }
    };
    el.addEventListener('scroll', clamp);
    return () => el.removeEventListener('scroll', clamp);
  }, []);

  const typed = fullText.slice(0, typedLength);
  const beforeClosing =
    typedLength <= closingIndex ? typed : fullText.slice(0, closingIndex);
  const closingTyped =
    typedLength <= closingIndex ? '' : fullText.slice(closingIndex, typedLength);

  return (
    <div
      className={
        active ? 'scene__letter-fly scene__letter-fly--active' : 'scene__letter-fly'
      }
      aria-hidden={!active}
      aria-live={active ? 'polite' : undefined}
    >
      <div className="scene__letter-sheet">
        <span className="scene__letter-band scene__letter-band--top" aria-hidden="true" />
        <span className="scene__letter-band scene__letter-band--middle" aria-hidden="true" />
        <span className="scene__letter-band scene__letter-band--bottom" aria-hidden="true" />
        <span className="scene__letter-crease" aria-hidden="true" />
        <div className="scene__letter-face" ref={faceRef}>
          <div className="scene__letter-content">
            {PAPER_DRAWINGS.map((drawing) => (
              <img
                key={drawing.src}
                className={`scene__letter-drawing ${drawing.className}`}
                src={drawing.src}
                alt=""
                aria-hidden="true"
              />
            ))}
            <div className="scene__letter-text-wrap" ref={textWrapRef}>
              {isTypewriter ? (
                <>
                  <p className="scene__letter-text">
                    {beforeClosing}
                    {!isTypingComplete && typedLength <= closingIndex ? (
                      <span className="scene__letter-caret" aria-hidden="true" />
                    ) : null}
                  </p>
                  {closingTyped ? (
                    <div className="scene__letter-closing">
                      <img
                        className="scene__letter-drawing scene__letter-drawing--5"
                        src={CLOSING_DRAWING_SRC}
                        alt=""
                        aria-hidden="true"
                      />
                      <p className="scene__letter-text scene__letter-text--closing">
                        {closingTyped}
                        {!isTypingComplete ? (
                          <span className="scene__letter-caret" aria-hidden="true" />
                        ) : null}
                      </p>
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  <div className="scene__letter-text scene__letter-text--paragraphs">
                    {letter.paragraphs.map((paragraph, index) => (
                      <p
                        key={index}
                        className={
                          index === 0 && letter.centerFirstParagraph
                            ? 'scene__letter-paragraph scene__letter-paragraph--centered'
                            : 'scene__letter-paragraph'
                        }
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                  <div className="scene__letter-closing">
                    <img
                      className="scene__letter-drawing scene__letter-drawing--5"
                      src={CLOSING_DRAWING_SRC}
                      alt=""
                      aria-hidden="true"
                    />
                    <p className="scene__letter-text scene__letter-text--closing">
                      {closingText}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
