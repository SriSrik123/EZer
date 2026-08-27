import { useCallback, useEffect, useState } from 'react'
import type { UserSkill } from '../types/skill'
import { deleteSkill, getAllSkills, putSkill, seedPresetsIfEmpty } from '../lib/db'
import { presetSkills } from '../lib/presetSkills'

export function useSkills() {
  const [skills, setSkills] = useState<UserSkill[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const all = await getAllSkills()
    setSkills(all)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function init() {
      await seedPresetsIfEmpty(presetSkills)
      if (!cancelled) {
        await refresh()
        setLoading(false)
      }
    }
    init()
    return () => {
      cancelled = true
    }
  }, [refresh])

  const saveSkill = useCallback(
    async (skill: UserSkill) => {
      await putSkill(skill)
      await refresh()
    },
    [refresh],
  )

  const removeSkill = useCallback(
    async (id: string) => {
      await deleteSkill(id)
      await refresh()
    },
    [refresh],
  )

  const toggleSkill = useCallback(
    async (id: string) => {
      const skill = skills.find((s) => s.id === id)
      if (!skill) return
      await saveSkill({ ...skill, isEnabled: !skill.isEnabled })
    },
    [skills, saveSkill],
  )

  return { skills, loading, saveSkill, removeSkill, toggleSkill, refresh }
}
