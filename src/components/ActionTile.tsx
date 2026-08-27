import { Power, Trash2 } from 'lucide-react'
import type { UserSkill } from '../types/skill'
import { SkillIcon } from './SkillIcon'

interface ActionTileProps {
  skill: UserSkill
  onRun: (skill: UserSkill) => void
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

export function ActionTile({ skill, onRun, onToggle, onDelete }: ActionTileProps) {
  return (
    <div
      className={`group relative flex flex-col justify-between rounded-2xl border p-4 shadow-sm transition-all ${
        skill.isEnabled
          ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
          : 'border-slate-200/60 bg-slate-50 opacity-60 dark:border-slate-800/60 dark:bg-slate-900/40'
      }`}
    >
      <div className="flex items-start justify-between">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${skill.colorScheme}1a`, color: skill.colorScheme }}
        >
          <SkillIcon name={skill.icon} className="h-6 w-6" />
        </div>
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            onClick={() => onToggle(skill.id)}
            title={skill.isEnabled ? 'Disable' : 'Enable'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <Power className="h-4 w-4" />
          </button>
          {!skill.isPreset && (
            <button
              type="button"
              onClick={() => onDelete(skill.id)}
              title="Delete"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{skill.title}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
          {skill.description}
        </p>
      </div>

      <button
        type="button"
        disabled={!skill.isEnabled}
        onClick={() => onRun(skill)}
        className="mt-4 w-full rounded-xl bg-slate-900 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 dark:disabled:bg-slate-800 dark:disabled:text-slate-600"
      >
        Run
      </button>
    </div>
  )
}
