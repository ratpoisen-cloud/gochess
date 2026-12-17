import { useMemo, useState, useRef, useCallback, useEffect, forwardRef } from 'react'
import { Chessboard } from 'react-chessboard'
import { useBoardStore } from '@/stores/boardStore'
import { useReactionStore } from '@/stores/reactionStore'
import { analyzeMove, moveEffects, type MoveFxItem } from '@/lib/boardMove'
import BoardCoordinates from './BoardCoordinates'
import CustomSquare, { type CustomSquareData } from './CustomSquare'
import type { EngineAPI } from '@/lib/engine'

/** Аргументы, с которыми react-chessboard вызывает `customSquare`. */
interface CustomSquareArgs {
  square: string
  children: React.ReactNode
  style: Record<string, string | number>
}

/**
 * Тип пропа `customSquare` у `<Chessboard>`.
 *
 * Библиотека типизирует его как `FC<CustomSquareProps>`, но рендерит через
 * `jsx(CustomSquare, { ref, ... })` — то есть принимает forwardRef-компонент.
 * Каст закрывает расхождение типов с рантайм-контрактом библиотеки.
 */
type ChessboardCustomSquare = NonNullable<React.ComponentProps<typeof Chessboard>['customSquare']>

interface ChessBoardProps {
  game?: EngineAPI | any
  position?: string
  lastMove: { from: string; to: string } | null
  checkSquare: string | null
  selectedSquare: string | null
  legalMoves: string[]
  onDrop: (source: string, target: string) => boolean
  onSquareClick: (square: string) => void
  onReactionSquare?: (square: string, clientX: number, clientY: number) => void
  boardWidth?: number
  boardOrientation?: 'white' | 'black'
  animationDuration?: number
  /**
   * Ключ позиции доски. При изменении доска перемонтируется с новой позицией
   * мгновенно. Нужен там, где позиция меняется скачком (смена задачи, сброс),
   * а не одним ходом: react-chessboard v4 при внешней смене `position`
   * ждёт `animationDuration` и сопоставляет фигуры по типу, из-за чего старые
   * фигуры «перелетают» на клетки новой позиции.
   */
  positionKey?: string | number
  defeatedKingSquare?: string | null
  endGameEmojis?: { square: string; url: string }[]
  visibleSquares?: string[] | null
  gameOverGray?: boolean
  arePiecesDraggable?: boolean
  customSquareStyles?: Record<string, React.CSSProperties>
  customCursor?: string
  onSquareMouseEnter?: (square: string) => void
  onSquareMouseLeave?: () => void
  bombs?: string[]
  impassableSquares?: string[]
  blessedSquares?: string[]
  shieldedSquares?: string[]
  frozenSquares?: string[]
  portalSquares?: string[]
}

export default function ChessBoard({
  game,
  position,
  lastMove,
  checkSquare,
  selectedSquare,
  onDrop,
  onSquareClick,
  onReactionSquare,
  boardWidth,
  boardOrientation = 'white',
  animationDuration = 200,
  positionKey,
  defeatedKingSquare,
  endGameEmojis = [],
  visibleSquares = null,
  gameOverGray,
  arePiecesDraggable = true,
  customSquareStyles = {},
  customCursor,
  onSquareMouseEnter,
  onSquareMouseLeave,
  bombs = [],
  impassableSquares = [],
  blessedSquares = [],
  shieldedSquares = [],
  frozenSquares = [],
  portalSquares = [],
}: ChessBoardProps) {
  const { getTheme, getPieceUrl, selectedPieceSet, isPixelArt, pieceHeight, pieceBottomMargin } = useBoardStore()
  const theme = getTheme()
  const [hoveredSquare, setHoveredSquare] = useState<string | null>(null)
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reactionEmojis = useReactionStore((s) => s.reactions)

  // Куда встала фигура: клетки с эффектами хода. Обычный ход поднимает пыль
  // из-под ноги, взятие — всплеск крови (при «епаште» пыль и кровь на разных
  // клетках и играют одновременно), рокировка — столб телепорта на клетках
  // короля и ладьи.
  // Определяем по двум соседним позициям — так эффект срабатывают только на
  // настоящем ходе: восстановление партии, отмена хода и смена задачи
  // меняют позицию сразу на несколько клеток и эффектов не дают.
  const currentPosition = position || game?.fen() || null
  const prevPositionRef = useRef<string | null>(null)
  const [moveFx, setMoveFx] = useState<{ seq: number; items: MoveFxItem[] } | null>(null)

  // Идёт ли сейчас анимация хода (react-chessboard двигает фигуру
  // animationDuration мс): на это время тени фигур отключаются через
  // --piece-shadow на контейнере — GPU-фильтр на летящей фигуре не пересчитывается.
  const [isBoardAnimating, setIsBoardAnimating] = useState(false)
  const boardAnimTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (boardAnimTimerRef.current) clearTimeout(boardAnimTimerRef.current)
  }, [])

  useEffect(() => {
    const prev = prevPositionRef.current
    prevPositionRef.current = currentPosition
    if (!prev || !currentPosition) return
    if (prev !== currentPosition) {
      setIsBoardAnimating(true)
      if (boardAnimTimerRef.current) clearTimeout(boardAnimTimerRef.current)
      boardAnimTimerRef.current = setTimeout(() => setIsBoardAnimating(false), animationDuration)
    }
    const move = analyzeMove(prev, currentPosition)
    if (!move) return
    setMoveFx((current) => ({
      seq: (current?.seq ?? 0) + 1,
      items: moveEffects(move),
    }))
  }, [currentPosition])

  const handleContextMenu = useCallback((square: string, e: React.MouseEvent) => {
    e.preventDefault()
    if (onReactionSquare) {
      onReactionSquare(square, e.clientX, e.clientY)
    }
  }, [onReactionSquare])

  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const handleTouchStart = useCallback((square: string, e: React.TouchEvent) => {
    const touch = e.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
    longPressTimer.current = setTimeout(() => {
      e.preventDefault()
      if (onReactionSquare) {
        onReactionSquare(square, touch.clientX, touch.clientY)
      }
      touchStartRef.current = null
    }, 500)
  }, [onReactionSquare])

  const handleTouchEnd = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
    touchStartRef.current = null
  }, [])

  const handleTouchMove = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
    touchStartRef.current = null
  }, [])

  // Moves for SELECTED piece (click-to-move)
  const selectedMoveDetails = useMemo(() => {
    if (!selectedSquare || !game?.moves) return []
    try {
      return game.moves({ square: selectedSquare as any, verbose: true })
    } catch {
      return []
    }
  }, [game, selectedSquare])

  // Moves for HOVERED piece (preview) — disabled when a piece is selected
  const hoveredMoveDetails = useMemo(() => {
    if (!hoveredSquare || selectedSquare || !game?.moves) return []
    try {
      return game.moves({ square: hoveredSquare as any, verbose: true })
    } catch {
      return []
    }
  }, [game, hoveredSquare, selectedSquare])

  // Active moves: priority = selected > hover
  const activeMoveDetails = selectedSquare ? selectedMoveDetails : hoveredMoveDetails
  const isCheckmate = game?.isCheckmate ? game.isCheckmate() : false
  const isGameOver = game?.isGameOver ? game.isGameOver() : false

  // Pre-compute sets/maps for fast lookup in customSquare
  const moveSet = useMemo(
    () => new Set<string>(activeMoveDetails.map((m: { to: string }) => m.to)),
    [activeMoveDetails]
  )
  const captureSet = useMemo(() => new Set<string>(
    activeMoveDetails
      .filter((m: { flags: string }) => m.flags.includes('c') || m.flags.includes('e'))
      .map((m: { to: string }) => m.to)
  ), [activeMoveDetails])
  const endGameEmojiMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const e of endGameEmojis) map.set(e.square, e.url)
    return map
  }, [endGameEmojis])
  const reactionEmojiMap = useMemo(() => {
    const map = new Map<string, { emojiUrl: string; id: string }>()
    for (const r of reactionEmojis) map.set(r.square, { emojiUrl: r.emojiUrl, id: r.id })
    return map
  }, [reactionEmojis])

  const customPieces = useMemo(() => {
    const pieces: Record<string, (args: { isDragging: boolean; squareWidth: number }) => React.ReactElement> = {}
    const codes = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP']
    const pixelArt = isPixelArt()
    codes.forEach((code) => {
      const height = pieceHeight(code)
      const bottomMargin = pieceBottomMargin(code)
      pieces[code] = ({ isDragging, squareWidth }) => (
        // react-chessboard вешает фигуру на div без размеров (width/height: auto),
        // поэтому «100%/100%» внутри не даёт картинке растянуться. Считаем размер
        // от squareWidth — он равен восьмой части доски.
        // База у всех наборов общая: видимый низ фигуры — на STANDARD_BOTTOM_GAP
        // от низа клетки. Прозрачное поле картинки компенсирует marginBottom,
        // высота фигуры — `heights` набора (см. boardStore).
        <div
          style={{
            width: squareWidth,
            height: squareWidth,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
        >
          <img
            src={getPieceUrl(code)}
            alt={code}
            style={{
              width: height === null ? '100%' : 'auto',
              height: height === null ? '100%' : squareWidth * height,
              marginBottom: squareWidth * bottomMargin,
              objectFit: 'contain',
              imageRendering: pixelArt ? 'pixelated' : 'auto',
              // Тень — в CSS-переменной --piece-shadow (index.css): на время
              // перетаскивания и анимации хода отключается (см. контейнер ниже),
              // в покое выглядит как раньше.
              filter: isDragging ? 'none' : 'var(--piece-shadow)',
              transform: isDragging ? 'scale(1.05)' : 'none',
            }}
            draggable={false}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        </div>
      )
    })
    return pieces
  }, [getPieceUrl, selectedPieceSet, isPixelArt, pieceHeight, pieceBottomMargin])

  // Данные клеток: подсветки, оверлеи, туман и данные для эффекта пыли.
  // react-chessboard вызывает `customSquare` как ТИП компонента, поэтому её
  // identity нельзя менять: смена функции перемонтирует все 64 клетки, а
  // вместе с ними — эффект пыли (его таймеры стартуют заново, и пыль
  // вспыхивает при каждом рендере доски, например при движении курсора).
  // Меняющиеся данные передаём через ref — сама функция стабильна навсегда.
  const squareData: CustomSquareData = {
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
    getPiece: (square: string) => (game?.get ? game.get(square as any) : null),
    onHoverSquare: setHoveredSquare,
    onSquareMouseEnter,
    onSquareMouseLeave,
    onContextMenu: handleContextMenu,
    onTouchStart: handleTouchStart,
    onTouchEnd: handleTouchEnd,
    onTouchMove: handleTouchMove,
  }
  const squareDataRef = useRef(squareData)
  squareDataRef.current = squareData

  // forwardRef — чтобы react-chessboard мог передать клетке свой ref
  // (иначе React ругается «Function components cannot be given refs»).
  // Экземпляр создаётся один раз: identity компонента менять нельзя.
  const customSquareRef = useRef<React.ForwardRefExoticComponent<
    CustomSquareArgs & React.RefAttributes<HTMLDivElement>
  > | null>(null)
  if (customSquareRef.current === null) {
    customSquareRef.current = forwardRef<HTMLDivElement, CustomSquareArgs>((args, ref) => (
      <CustomSquare {...squareDataRef.current} {...args} ref={ref} />
    ))
  }
  const customSquare = customSquareRef.current as unknown as ChessboardCustomSquare

  return (
    <div
      className="relative w-full h-full"
      style={{
        ...(gameOverGray ? { filter: 'grayscale(1) contrast(0.85) brightness(0.9)' } : {}),
        cursor: customCursor || 'inherit',
        '--board-highlight-possible': theme.highlightPossible,
        '--board-highlight-possible-shadow': theme.highlightPossibleShadow,
        '--board-highlight-capture': theme.highlightCapture,
        '--board-highlight-capture-shadow': theme.highlightCaptureShadow,
        '--board-highlight-selected': theme.highlightSelected,
        ...(isBoardAnimating ? { '--piece-shadow': 'none' } : {}),
      } as React.CSSProperties}
    >
      {customCursor && (
        <style>
          {`
            [id="GoChessBoardMain"] *, [id="GoChessBoardMain"] {
              cursor: ${customCursor} !important;
            }
          `}
        </style>
      )}
      <Chessboard
        id="GoChessBoardMain"
        key={positionKey ?? 'gochess-board'}
        position={position || game?.fen()}
        arePiecesDraggable={arePiecesDraggable}
        onPieceDrop={(source, target) => {
          setHoveredSquare(null)
          return onDrop(source, target)
        }}
        onSquareClick={onSquareClick}
        onPromotionCheck={() => false}
        boardOrientation={boardOrientation}
        boardWidth={boardWidth}
        customDarkSquareStyle={{ backgroundColor: theme.blackSquare }}
        customLightSquareStyle={{ backgroundColor: theme.whiteSquare }}
        customPieces={customPieces}
        animationDuration={animationDuration}
        showBoardNotation={false}
        customSquareStyles={customSquareStyles}
        customSquare={customSquare}
      />
      {boardWidth && (
        <BoardCoordinates
          boardWidth={boardWidth}
          orientation={boardOrientation}
          lightSquare={theme.whiteSquare}
          darkSquare={theme.blackSquare}
        />
      )}
    </div>
  )
}
