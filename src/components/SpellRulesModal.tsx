import Modal from './Modal'
import Button from './Button'
import { SPELL_DETAILS } from './board/SpellInfoPanel'
import { SPELL_UNLOCK, type SpellName } from '@/lib/spellChessEngine'
import { SPELL_ORDER, spellIconFile, spellManaCost, isFreeSpell, isSpellAvailableTo } from '@/lib/spellMeta'

interface SpellRulesModalProps {
  isOpen: boolean
  onClose: () => void
  playerColor?: 'w' | 'b' | null
}

const RULES: Array<{ title: string; body: string }> = [
  {
    title: 'Победа — только взятие короля',
    body: 'Взять короля соперника. Это единственный способ закончить партию. Партия не заканчивается ни матом, ни патом, ни ничьей.',
  },
  {
    title: 'Шаха не существует',
    body: 'У короля нет режима «в шахе». Ходы, которые оставляют вашего короля под ударом, разрешены — и соперник не получит за это ни шаха, ни мата. Король защищается только реальными фигурами.',
  },
  {
    title: 'Свободные и завершающие',
    body: 'Свободное заклинание не заканчивает ход — после него можно сходить фигурой. Завершающее заканчивает ход, передавая право хода сопернику.',
  },
  {
    title: 'Экономика маны и жатва',
    body: 'Заклинания требуют ману (💧). В начале каждого своего хода вы получаете +1 ману (максимум 10). Взятия вражеских фигур приносят бонус маны: +1 за пешку, +2 за коня/слона, +3 за ладью/ферзя.',
  },
  {
    title: 'Открытие по тирам',
    body: 'Заклинания становятся доступны по ходу партии. Базовые открыты с 1-го хода, тактические — с 4-го хода (полуход 7), ультимейты — в разгаре миттельшпиля.',
  },
  {
    title: 'Короли неуязвимы к магии',
    body: 'Заморозка, молния и взрыв не действуют на королей. Короля можно только взять обычной фигурой.',
  },
  {
    title: 'Зонирование взрывным зарядом',
    body: 'Установленная мина тикает 1 ход и взрывается в начале следующего хода установившего её игрока. Защищайте фигуры благословением или уводите их из зоны 3х3.',
  },
]

export default function SpellRulesModal({ isOpen, onClose, playerColor = null }: SpellRulesModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Магия: Правила" maxWidth="max-w-2xl">
      <div className="space-y-6 pt-2 text-left">
        <div className="space-y-3">
          {RULES.map((rule, index) => (
            <div key={rule.title} className="flex gap-3 items-start">
              <div className="w-6 h-6 shrink-0 rounded-[var(--radius-4)] bg-[rgba(126,184,126,0.1)] flex items-center justify-center text-[var(--accent-brand)] font-bold text-[11px]">
                {index + 1}
              </div>
              <div>
                <h4 className="text-sm font-bold tracking-wide mb-1">{rule.title}</h4>
                <p className="text-[11px] text-text-secondary leading-[1.6]">{rule.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-widest mb-1">Заклинания</h4>
          <p className="text-[11px] text-text-secondary leading-[1.6] mb-3">
            Порядок — по открытию в игре. Заклинания требуют ману (💧): часть доступна только одной стороне.
          </p>

          <div className="space-y-2">
            {SPELL_ORDER.map((spell: SpellName) => {
              const details = SPELL_DETAILS[spell]
              const mine = playerColor ? isSpellAvailableTo(spell, playerColor) : null

              return (
                <div
                  key={spell}
                  className={`flex gap-3 p-[var(--space-12)] rounded-[var(--radius-8)] border ${
                    mine === false
                      ? 'border-[rgba(255,255,255,0.05)] opacity-45'
                      : 'border-[rgba(255,255,255,0.08)]'
                  }`}
                >
                  <img src={spellIconFile(spell)} alt="" className="w-8 h-8 shrink-0 pixelated" />

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 mb-1">
                      <span className="font-bold text-sm">{details.name}</span>
                      <span className="text-[10px] uppercase tracking-widest text-[#70c0ff] font-bold">
                        💧 {spellManaCost(spell)}
                      </span>
                      <span className="text-[10px] uppercase tracking-widest text-[var(--accent-brand)]">
                        {isFreeSpell(spell) ? 'свободное' : 'завершает ход'}
                      </span>
                      <span className="text-[10px] text-text-secondary">с полухода {SPELL_UNLOCK[spell]}</span>
                      {spell === 'divineGrace' && <span className="text-[10px] text-text-secondary">(только белым)</span>}
                      {(spell === 'shadowGrave' || spell === 'mirage') && <span className="text-[10px] text-text-secondary">(только чёрным)</span>}
                    </div>
                    <p className="text-[11px] text-text-secondary leading-[1.6]">{details.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="pt-2">
          <Button fullWidth onClick={onClose}>Понятно</Button>
        </div>
      </div>
    </Modal>
  )
}