import { forwardRef, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode, type TouchEvent as ReactTouchEvent } from 'react'
import MoveDust from './MoveDust'
import MoveSplash from './MoveSplash'
import MoveTeleport from './MoveTeleport'
import type { MoveFxItem } from '@/lib/boardMove'

const BASE = import.meta.env.BASE_URL || '/'

/** Эффекты одного хода: что и на каких клетках показывать. */
export interface MoveFx {
  /** Счётчик запусков: с новым ходом растёт и перезапускает эффекты. */
  seq: number
  /**
   * Клетки с эффектами: пыль под приземлившейся фигурой (обычная — ход на
   * одно поле, прыжковая `jump` — на два и больше), кровь на клетке снятой
   * фигуры, столб телепорта при рокировке. Обычное взятие — одна клетка
   * с кровью; «епашт» — две клетки: пыль и кровь играют одновременно;
   * рокировка — две клетки с телепортом (король и ладья).
   */
  items: MoveFxItem[]
}

/** Данные, которые нужны клетке для отрисовки подсветок и оверлеев. */
export interface CustomSquareData {
  moveSet: Set<string>
  captureSet: Set<string>
  endGameEmojiMap: Map<string, string>
  reactionEmojiMap: Map<string, { emojiUrl: string; id: string }>
  visibleSquares: string[] | null
  boardOrientation: 'white' | 'black'
  selectedSquare: string | null
  lastMove: { from: string; to: string } | null
  checkSquare: string | null
  isGameOver: boolean
  isCheckmate: boolean
  defeatedKingSquare?: string | null
  bombs: string[]
  impassableSquares?: string[]
  blessedSquares?: string[]
  shieldedSquares?: string[]
  frozenSquares?: string[]
  portalSquares?: string[]
  /** Клетка с эффектом хода и счётчик запусков. */
  moveFx: MoveFx | null
  animationDuration: number
  getPiece: (square: string) => unknown
  onHoverSquare: (square: string | null) => void
  onSquareMouseEnter?: (square: string) => void
  onSquareMouseLeave?: () => void
  onContextMenu: (square: string, e: ReactMouseEvent) => void
  onTouchStart: (square: string, e: ReactTouchEvent) => void
  onTouchEnd: () => void
  onTouchMove: () => void
}

interface CustomSquareProps extends CustomSquareData {
  square: string
  children: ReactNode
  style: Record<string, string | number>
}

/**
 * Одна клетка доски: фигура, туман, подсветки, оверлеи и пыль из-под ноги.
 *
 * Вынесено отдельным компонентом (а не телом `customSquare`) потому, что
 * react-chessboard вызывает `customSquare` как тип компонента. Если такая
 * функция меняет identity, React перемонтирует все 64 клетки, а вместе с
 * ними — эффект пыли: его таймеры стартуют заново и пыль проигрывается
 * при каждом рендере доски. Здесь компонент стабилен, меняются только пропы.
 */
const CustomSquare = forwardRef<HTMLDivElement, CustomSquareProps>(function CustomSquare(
  {
    square,
    children,
    style,
    moveSet,
    captureSet,
    endGameEmojiMap,
    reactionEmojiMap,
    visibleSquares,
    boardOrientation,
    selectedSquare,
    lastMove,
    checkSquare,
    isGameOver,
    isCheckmate,
    defeatedKingSquare,
    bombs,
    impassableSquares,
    blessedSquares,
    shieldedSquares,
    frozenSquares,
    portalSquares,
    moveFx,
    animationDuration,
    getPiece,
    onHoverSquare,
    onSquareMouseEnter,
    onSquareMouseLeave,
    onContextMenu,
    onTouchStart,
    onTouchEnd,
    onTouchMove,
  },
  ref,
) {
  const isSquareVisible = !visibleSquares || visibleSquares.includes(square)

  const fileIdx = square.charCodeAt(0) - 97
  const rankIdx = 8 - parseInt(square[1], 10)
  const x = boardOrientation === 'black' ? 7 - fileIdx : fileIdx
  const y = boardOrientation === 'black' ? 7 - rankIdx : rankIdx
  const bgX = (x / 11) * 100
  const bgY = (y / 11) * 100

  const isActiveMove = moveSet.has(square) && isSquareVisible
  const isActiveCapture = captureSet.has(square) && isSquareVisible
  const isSelected = selectedSquare === square && isSquareVisible
  const isLastMove = lastMove && (lastMove.from === square || lastMove.to === square) && isSquareVisible
  const isCheck = checkSquare === square && isSquareVisible
  // Клетка с эффектом хода: пыль под фигурой или кровь снятой фигуры.
  const fxKind = moveFx?.items.find((item) => item.square === square)?.kind

  const endGameUrl = endGameEmojiMap.get(square)
  const reactionEmoji = reactionEmojiMap.get(square)

  return (
    <div
      ref={ref}
      style={{ ...style, position: 'relative' } as CSSProperties}
      data-square={square}
      className={`
          ${isSelected ? 'highlight-selected' : ''}
          ${isLastMove ? 'highlight-last-move' : ''}
          ${isCheck ? 'highlight-check' : ''}
        `}
      onMouseEnter={() => {
        if (isGameOver) return
        if (getPiece(square)) onHoverSquare(square)
        onSquareMouseEnter?.(square)
      }}
      onMouseLeave={() => {
        onHoverSquare(null)
        onSquareMouseLeave?.()
      }}
      onContextMenu={(e) => onContextMenu(square, e)}
      onTouchStart={(e) => onTouchStart(square, e)}
      onTouchEnd={onTouchEnd}
      onTouchMove={onTouchMove}
    >
      <div
        key="piece"
        style={{
          width: '100%',
          height: '100%',
          transform: (defeatedKingSquare === square || (isCheckmate && isCheck)) ? 'rotate(90deg)' : 'none',
          transition: 'transform 0.8s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.8s ease-in-out',
          transformOrigin: 'center center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1,
          opacity: isSquareVisible ? 1 : 0
        }}
      >
        {children}
      </div>

      {/* Слой тумана рендерим только в режиме тумана: без него узел жил в DOM
          всегда (display:none) — 64 лишних узла на каждой доске. Текстура —
          растр fog.png с уже применёнными grayscale/contrast/brightness,
          поэтому CSS-filter на клетке больше не нужен. */}
      {visibleSquares && (
        <div
          key="fog"
          className="absolute inset-0 z-10 pointer-events-none transition-opacity duration-700 ease-in-out"
          style={{
            backgroundColor: '#1a1c2c',
            backgroundImage: `url(${BASE}engine/fog.png)`,
            backgroundSize: '1200%',
            backgroundRepeat: 'repeat',
            backgroundPosition: `${bgX}% ${bgY}%`,
            backgroundBlendMode: 'overlay',
            imageRendering: 'pixelated',
            opacity: isSquareVisible ? 0 : 1,
          }}
        />
      )}

      {/* Ключи обязательны: без них React сверяет соседей по индексу, и при
          появлении/исчезновении подсветки эффект пыли перемонтируется —
          его таймеры стартуют заново и пыль вспыхивает без хода. */}
      {isActiveMove && !isActiveCapture && <div key="move-highlight" className="highlight-possible" />}
      {isActiveCapture && <div key="capture-highlight" className="highlight-capture" />}

      {fxKind === 'dust' && (
        <MoveDust key={`dust-${moveFx?.seq}`} delay={animationDuration} />
      )}
      {fxKind === 'jump' && (
        <MoveDust
          key={`jump-${moveFx?.seq}`}
          delay={animationDuration}
          duration={900}
          src={`${BASE}effects/JumpFootDust.gif`}
        />
      )}
      {fxKind === 'blood' && (
        <MoveSplash key={`splash-${moveFx?.seq}`} delay={animationDuration} />
      )}
      {fxKind === 'teleport' && (
        <MoveTeleport key={`teleport-${moveFx?.seq}`} delay={animationDuration} />
      )}

      {bombs.includes(square) && isSquareVisible && (
        <div key="bomb" className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="animate-pulse flex items-center justify-center" style={{ width: '45%', height: '45%', filter: 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.75))' }}>
            <img src={`${BASE}emojis/spells/bomb.png`} alt="bomb" className="w-full h-full object-contain" style={{ imageRendering: 'pixelated' }} />
          </div>
        </div>
      )}

      {impassableSquares?.includes(square) && isSquareVisible && (
        <div key="barricade" className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 border border-white/25 bg-black/35">
          <img
            src={`${BASE}emojis/spells/barricade.png`}
            alt="barricade"
            className="w-[62%] h-[62%] object-contain opacity-90"
            style={{ imageRendering: 'pixelated', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.8))' }}
          />
        </div>
      )}

      {portalSquares?.includes(square) && isSquareVisible && (
        <div key="portal" className="absolute inset-0 flex items-center justify-center pointer-events-none z-15">
          <img
            src={`${BASE}emojis/spells/portal.png`}
            alt="portal"
            className="w-[50%] h-[50%] object-contain opacity-80 animate-pulse"
            style={{ imageRendering: 'pixelated', filter: 'drop-shadow(0 0 6px rgba(160, 32, 240, 0.85))' }}
          />
        </div>
      )}

      {shieldedSquares?.includes(square) && isSquareVisible && (
        <div key="shield" className="absolute top-[4%] left-[4%] w-[26%] h-[26%] pointer-events-none z-30">
          <img
            src={`${BASE}emojis/spells/shield.png`}
            alt="shield"
            className="w-full h-full object-contain"
            style={{ imageRendering: 'pixelated', filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.9))' }}
          />
        </div>
      )}

      {blessedSquares?.includes(square) && isSquareVisible && (
        <div key="blessed" className="absolute top-[4%] right-[4%] w-[26%] h-[26%] pointer-events-none z-30">
          <img
            src={`${BASE}emojis/spells/divineGrace.png`}
            alt="blessed"
            className="w-full h-full object-contain"
            style={{ imageRendering: 'pixelated', filter: 'drop-shadow(0 0 4px rgba(255, 215, 0, 0.85))' }}
          />
        </div>
      )}

      {frozenSquares?.includes(square) && isSquareVisible && (
        <div key="frozen" className="absolute bottom-[4%] left-[4%] w-[24%] h-[24%] pointer-events-none z-30">
          <img
            src={`${BASE}emojis/spells/freezing.png`}
            alt="frozen"
            className="w-full h-full object-contain opacity-90"
            style={{ imageRendering: 'pixelated', filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.9))' }}
          />
        </div>
      )}

      {endGameUrl && (
        <div key="endgame" className="absolute inset-0 flex items-center justify-center pointer-events-none z-[60]">
          <div className="animate-bounce-subtle flex items-center justify-center" style={{ width: '60%', height: '60%', filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))' }}>
            <img src={endGameUrl} alt="endgame-status" className="w-full h-full object-contain" />
          </div>
        </div>
      )}

      {reactionEmoji && (
        <div key="reaction" className="absolute inset-0 flex items-center justify-center pointer-events-none z-50">
          <div className="animate-bounce flex items-center justify-center" style={{ width: '45%', height: '45%' }}>
            <img src={reactionEmoji.emojiUrl} alt="reaction" className="w-full h-full object-contain" />
          </div>
        </div>
      )}
    </div>
  )
})

export default CustomSquare
