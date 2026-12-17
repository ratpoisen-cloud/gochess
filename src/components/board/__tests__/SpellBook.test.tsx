import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { SpellBook } from '@/components/board/SpellBook'

describe('SpellBook', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders header, turn number and mana gauge', () => {
    render(
      <SpellBook
        playerColor="w"
        mana={4}
        turnNumber={3}
        activeSpell={null}
        hasCastSpellThisTurn={false}
        isMyTurn={true}
        onSpellClick={() => {}}
      />
    )

    expect(screen.getByText('Книга заклинаний')).toBeTruthy()
    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('4').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('/ 10')).toBeTruthy()
    expect(screen.getByText('+1 каждый ход')).toBeTruthy()
  })

  it('renders color-specific spells for white', () => {
    render(
      <SpellBook
        playerColor="w"
        mana={5}
        turnNumber={15}
        activeSpell={null}
        hasCastSpellThisTurn={false}
        isMyTurn={true}
        onSpellClick={() => {}}
      />
    )

    expect(screen.getAllByText('Прыжок').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Барьер')).toBeTruthy()
    expect(screen.getByText('Цепная Молния')).toBeTruthy()
    expect(screen.getByText('Берсерк')).toBeTruthy()
    expect(screen.getByText('Божья Благодать')).toBeTruthy()
    expect(screen.queryByText('Теневая Могила')).toBeNull()
    expect(screen.queryByText('Мираж')).toBeNull()
  })

  it('renders color-specific spells for black', () => {
    render(
      <SpellBook
        playerColor="b"
        mana={5}
        turnNumber={15}
        activeSpell={null}
        hasCastSpellThisTurn={false}
        isMyTurn={true}
        onSpellClick={() => {}}
      />
    )

    expect(screen.getAllByText('Теневая Могила').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Мираж')).toBeTruthy()
    expect(screen.queryByText('Берсерк')).toBeNull()
    expect(screen.queryByText('Божья Благодать')).toBeNull()
  })

  it('triggers onSpellClick when clicking an affordable, unlocked spell', () => {
    const onSpellClick = vi.fn()
    render(
      <SpellBook
        playerColor="w"
        mana={5}
        turnNumber={10}
        activeSpell={null}
        hasCastSpellThisTurn={false}
        isMyTurn={true}
        onSpellClick={onSpellClick}
      />
    )

    const jumpButton = screen.getAllByText('Прыжок')[0].closest('button')
    expect(jumpButton).toBeTruthy()
    fireEvent.click(jumpButton!)
    expect(onSpellClick).toHaveBeenCalledWith('jump')
  })

  it('shows description for active spell', () => {
    render(
      <SpellBook
        playerColor="w"
        mana={5}
        turnNumber={10}
        activeSpell="barricade"
        hasCastSpellThisTurn={false}
        isMyTurn={true}
        onSpellClick={() => {}}
      />
    )

    expect(screen.getByText(/Воздвигает непроходимую стену/)).toBeTruthy()
    expect(screen.getByText(/нажмите на клетку доски/i)).toBeTruthy()
  })

  it('triggers onOpenRules when clicking rules button', () => {
    const onOpenRules = vi.fn()
    render(
      <SpellBook
        playerColor="w"
        mana={5}
        turnNumber={5}
        activeSpell={null}
        hasCastSpellThisTurn={false}
        isMyTurn={true}
        onSpellClick={() => {}}
        onOpenRules={onOpenRules}
      />
    )

    fireEvent.click(screen.getByText('Кодекс магии и правила'))
    expect(onOpenRules).toHaveBeenCalledTimes(1)
  })
})
