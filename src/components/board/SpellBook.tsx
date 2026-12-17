import React, { useState } from 'react'
import {
  type SpellName,
  SPELL_UNLOCK,
  TERMINAL_ACTIONS,
  FREE_ACTIONS,
  MANA_COSTS,
  defaultCharges,
} from '@/lib/spellChessEngine'
import { SPELL_DETAILS } from './SpellInfoPanel'
import { spellIconFile } from '@/lib/spellMeta'
import type { Color } from '@/types'

const TARGET_HINTS: Record<SpellName, string> = {
  jump: 'Цель: не-конь (прыжок через фигуру)',
  shield: 'Цель: своя фигура (защита на 2 хода)',
  barricade: 'Цель: пустая клетка (стена на 2 хода)',
  portal: 'Цель: 2 пустые клетки (пара порталов)',
  chainLightning: 'Цель: фигура врага (+ смежная цель)',
  freeze: 'Цель: клетка (заморозка 3х3 на 3 хода)',
  blast: 'Цель: пустая клетка (мина 3х3)',
  berserk: 'Цель: своя фигура (превращение)',
  divineGrace: 'Цель: клетка (снятие льда + благословение)',
  shadowGrave: 'Цель: фигура врага (жертва слабой своей)',
  mirage: 'Цель: 2 свои фигуры (обмен местами)',
}

interface SpellBookProps {
  playerColor: Color
  mana: number
  turnNumber: number
  activeSpell: SpellName | null
  hoveredSpell?: SpellName | null
  hasCastSpellThisTurn: boolean
  isMyTurn: boolean
  onSpellClick: (spell: SpellName) => void
  onSpellHover?: (spell: SpellName | null) => void
  onOpenRules?: () => void
}

export const SpellBook: React.FC<SpellBookProps> = ({
  playerColor,
  mana,
  turnNumber,
  activeSpell,
  hoveredSpell,
  hasCastSpellThisTurn,
  isMyTurn,
  onSpellClick,
  onSpellHover,
  onOpenRules,
}) => {
  const [localHover, setLocalHover] = useState<SpellName | null>(null)

  const maxChargesMap = defaultCharges(playerColor)
  const spells = Object.keys(maxChargesMap) as SpellName[]

  const visibleSpells = spells
    .filter((s) => maxChargesMap[s] > 0)
    .sort((a, b) => SPELL_UNLOCK[a] - SPELL_UNLOCK[b])

  const focusedSpell: SpellName =
    hoveredSpell || localHover || activeSpell || visibleSpells[0]

  const details = SPELL_DETAILS[focusedSpell]
  const focusedUnlockTurn = SPELL_UNLOCK[focusedSpell]
  const isFocusedUnlocked = turnNumber >= focusedUnlockTurn
  const focusedCost = MANA_COSTS[focusedSpell]
  const canAffordFocused = mana >= focusedCost
  const isFocusedTerminal = TERMINAL_ACTIONS.includes(focusedSpell)
  const isFocusedSelected = activeSpell === focusedSpell
  const isFocusedSpent = hasCastSpellThisTurn && FREE_ACTIONS.includes(focusedSpell)

  const handleTileClick = (spell: SpellName, canCast: boolean) => {
    setLocalHover(spell)
    onSpellHover?.(spell)
    if (canCast || activeSpell === spell) {
      onSpellClick(spell)
    }
  }

  return (
    <div className="border border-[var(--border)] rounded-[var(--radius-8)] bg-[var(--surface-elevated)] p-[var(--space-16)] flex flex-col gap-[var(--space-12)] select-none">
      {/* Шапка: Книга заклинаний и номер хода */}
      <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 bg-[var(--accent-brand)]" />
          <h3 className="text-xs font-bold tracking-[0.14em] uppercase text-text">
            Книга заклинаний
          </h3>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-[var(--radius-4)] bg-white/[0.04] border border-[var(--border)]">
          <span className="text-[9px] text-text-secondary uppercase tracking-wider font-semibold">
            Ход
          </span>
          <span className="text-xs font-bold text-[var(--accent-brand)]">
            {turnNumber}
          </span>
        </div>
      </div>

      {/* Шкала маны: 10 пиксельных сегментов */}
      <div className="flex flex-col gap-2 p-2.5 rounded-[var(--radius-8)] bg-[var(--bg)] border border-[var(--border)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 bg-[#5db4ff]" />
            <span className="text-[10px] font-bold tracking-wider uppercase text-text">
              Мана
            </span>
          </div>
          <div className="text-xs font-bold tracking-wider">
            <span className="text-[#5db4ff]">{mana}</span>
            <span className="text-text-secondary"> / 10</span>
          </div>
        </div>

        {/* 10 пиксельных ячеек маны */}
        <div className="grid grid-cols-10 gap-1 h-3 items-center">
          {Array.from({ length: 10 }).map((_, i) => {
            const filled = i < mana
            return (
              <div
                key={i}
                className={`h-full rounded-[2px] transition-colors duration-200 ${
                  filled
                    ? 'bg-[#5db4ff] border border-[#9fd4ff]/60'
                    : 'bg-white/[0.04] border border-white/[0.08]'
                }`}
              />
            )
          })}
        </div>

        <div className="flex items-center justify-between text-[9px] text-text-secondary pt-0.5">
          <span>+1 каждый ход</span>
          <span>Жатва: +1..3 за взятие</span>
        </div>

        {hasCastSpellThisTurn && (
          <div className="text-[9px] font-bold text-[var(--accent-brand)] uppercase tracking-wider text-center pt-1 border-t border-white/[0.06]">
            Свободное заклинание применено
          </div>
        )}
      </div>

      {/* Сетка 3x3 на десктопе (на мобилке выбор идёт через SpellBar под доской) */}
      <div className="hidden game:grid w-full max-w-[250px] mx-auto grid-cols-3 gap-2">
        {visibleSpells.map((spell) => {
          const spellDetails = SPELL_DETAILS[spell]
          const unlockTurn = SPELL_UNLOCK[spell]
          const isUnlocked = turnNumber >= unlockTurn
          const cost = MANA_COSTS[spell]
          const canAfford = mana >= cost
          const isSelected = activeSpell === spell
          const isHovered = (hoveredSpell || localHover) === spell
          const isFreeAction = FREE_ACTIONS.includes(spell)
          const spentThisTurn = hasCastSpellThisTurn && isFreeAction
          const canCast = isMyTurn && isUnlocked && canAfford && !spentThisTurn

          return (
            <button
              key={spell}
              type="button"
              title={`${spellDetails.name} (${cost} маны)`}
              onClick={() => handleTileClick(spell, canCast)}
              onMouseEnter={() => {
                setLocalHover(spell)
                onSpellHover?.(spell)
              }}
              onMouseLeave={() => {
                setLocalHover(null)
                onSpellHover?.(null)
              }}
              className={`
                group relative aspect-square rounded-[var(--radius-8)] border flex items-center justify-center p-1 transition-colors overflow-hidden
                ${
                  isSelected
                    ? 'border-2 border-[var(--accent-brand)] bg-[rgba(126,184,126,0.18)]'
                    : isHovered
                    ? 'border-[var(--accent-brand)] bg-white/[0.08] cursor-pointer'
                    : canCast
                    ? 'border-white/[0.14] bg-white/[0.03] hover:border-[var(--accent-brand)] hover:bg-white/[0.06] cursor-pointer'
                    : 'border-white/[0.06] bg-black/40 opacity-55 cursor-pointer'
                }
              `}
            >
              {/* Бейдж стоимости маны в верхнем правом углу */}
              <span className="absolute top-1 right-1 z-10 inline-flex items-center gap-0.5 text-[9px] font-bold text-[#5db4ff] bg-black/85 px-1 py-0.5 rounded border border-[#5db4ff]/40 leading-none pointer-events-none">
                <span className="w-1.5 h-1.5 bg-[#5db4ff] inline-block" />
                {cost}
              </span>

              {/* Иконка заклинания — занимает 90% плитки */}
              <img
                src={spellIconFile(spell)}
                alt={spellDetails.name}
                className={`w-[90%] h-[90%] object-contain pixelated transition-transform ${
                  !canCast && !isSelected ? 'grayscale opacity-40' : 'group-hover:scale-105'
                }`}
              />

              {/* Скрытый текст для доступности и тестов */}
              <span className="sr-only">{spellDetails.name}</span>

              {/* Оверлей блокировки по ходу партии */}
              {!isUnlocked && (
                <div className="absolute inset-0 z-20 bg-black/80 rounded-[var(--radius-8)] flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[15px] font-bold text-white">
                    {unlockTurn}
                  </span>
                  <span className="text-[8px] text-text-secondary uppercase tracking-widest leading-none">
                    ход
                  </span>
                </div>
              )}
            </button>
          )
        })}
      </div>

      {/* Карточка описания заклинания */}
      <div className="p-3 rounded-[var(--radius-8)] bg-[var(--bg)] border border-[var(--border)] min-h-[110px] flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-bold text-[var(--accent-brand)] uppercase tracking-wider truncate">
              {details.name}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5db4ff]">
                <span className="w-1.5 h-1.5 bg-[#5db4ff] inline-block" />
                {focusedCost}
              </span>
              <span
                className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded leading-none ${
                  isFocusedTerminal
                    ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                    : 'bg-[var(--accent-soft)] text-[var(--accent-brand)]'
                }`}
              >
                {details.type}
              </span>
            </div>
          </div>

          <div className="mb-1.5">
            {!isFocusedUnlocked ? (
              <span className="text-[9px] font-bold text-text-secondary uppercase tracking-wide">
                Откроется на {focusedUnlockTurn}-м ходу
              </span>
            ) : !canAffordFocused ? (
              <span className="text-[9px] font-bold text-[var(--danger)] uppercase tracking-wide">
                Не хватает маны ({mana}/{focusedCost})
              </span>
            ) : isFocusedSpent ? (
              <span className="text-[9px] font-bold text-text-secondary uppercase tracking-wide">
                Свободное уже использовано в этот ход
              </span>
            ) : isFocusedSelected ? (
              <span className="text-[9px] font-bold text-[var(--accent-brand)] uppercase tracking-wide animate-pulse">
                Выбрано — нажмите на клетку доски
              </span>
            ) : (
              <span className="text-[9px] font-bold text-[var(--accent-brand)] uppercase tracking-wide">
                Готово к применению
              </span>
            )}
          </div>

          <p className="text-[10px] leading-relaxed text-text-secondary">
            {details.desc}
          </p>
        </div>

        <div className="pt-1.5 border-t border-white/[0.06] text-[9px] text-[var(--accent-brand)] font-semibold">
          {TARGET_HINTS[focusedSpell]}
        </div>
      </div>

      {/* Кнопка открытия правил */}
      {onOpenRules && (
        <button
          type="button"
          onClick={onOpenRules}
          className="w-full py-2 text-[9px] font-bold text-text-secondary uppercase tracking-[0.14em] hover:text-[var(--accent-brand)] transition-colors border border-dashed border-white/[0.12] rounded-[var(--radius-4)] hover:border-[var(--accent-brand)]"
        >
          Кодекс магии и правила
        </button>
      )}
    </div>
  )
}
