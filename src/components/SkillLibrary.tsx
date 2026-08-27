import type { UserSkill } from '../types/skill'
import { ActionTile } from './ActionTile'

interface SkillLibraryProps {
  skills: UserSkill[]
  onRun: (skill: UserSkill) => void
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

export function SkillLibrary({ skills, onRun, onToggle, onDelete }: SkillLibraryProps) {
  if (skills.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-400 dark:border-slate-800">
        No skills yet. Build one with the AI Builder.
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {skills.map((skill) => (
        <ActionTile
          key={skill.id}
          skill={skill}
          onRun={onRun}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
