import type { Letter } from '../../content/letterContent';

interface LetterSheetProps {
  /** Письмо для отображения. */
  letter: Letter;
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
 * Текст письма (абзацы, подпись и P.S.) показывается целиком; при
 * перелистывании лист быстро и плавно проявляется (см. .scene__letter-sheet).
 * Длинное письмо прокручивается свайпом вверх/вниз внутри карточки
 * (overflow на .scene__letter-face). Рисунки лежат за текстом (z-index ниже)
 * и прокручиваются вместе с ним.
 */
export function LetterSheet({ letter, active }: LetterSheetProps) {
  const closingText = [letter.signature, letter.postscript].filter(Boolean).join('\n\n');

  return (
    <div
      className={
        active ? 'scene__letter-fly scene__letter-fly--active' : 'scene__letter-fly'
      }
      aria-hidden={!active}
    >
      <div className="scene__letter-sheet">
        <span className="scene__letter-band scene__letter-band--top" aria-hidden="true" />
        <span className="scene__letter-band scene__letter-band--middle" aria-hidden="true" />
        <span className="scene__letter-band scene__letter-band--bottom" aria-hidden="true" />
        <span className="scene__letter-crease" aria-hidden="true" />
        <div className="scene__letter-face">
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
            <div className="scene__letter-text-wrap">
              <div className="scene__letter-text">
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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
