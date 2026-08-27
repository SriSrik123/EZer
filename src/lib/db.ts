import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { SkillRunResult, UserSkill } from '../types/skill'

const DB_NAME = 'ezer-store'
const DB_VERSION = 1

interface EZerDB extends DBSchema {
  skills: {
    key: string
    value: UserSkill
    indexes: { 'by-createdAt': string }
  }
  runs: {
    key: string
    value: SkillRunResult & { runId: string }
    indexes: { 'by-skillId': string }
  }
}

let dbPromise: Promise<IDBPDatabase<EZerDB>> | null = null

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<EZerDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const skills = db.createObjectStore('skills', { keyPath: 'id' })
        skills.createIndex('by-createdAt', 'createdAt')

        const runs = db.createObjectStore('runs', { keyPath: 'runId' })
        runs.createIndex('by-skillId', 'skillId')
      },
    })
  }
  return dbPromise
}

export async function getAllSkills(): Promise<UserSkill[]> {
  const db = await getDB()
  const all = await db.getAllFromIndex('skills', 'by-createdAt')
  return all.reverse()
}

export async function getSkill(id: string): Promise<UserSkill | undefined> {
  const db = await getDB()
  return db.get('skills', id)
}

export async function putSkill(skill: UserSkill): Promise<void> {
  const db = await getDB()
  await db.put('skills', skill)
}

export async function deleteSkill(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('skills', id)
}

export async function saveRunResult(result: SkillRunResult): Promise<void> {
  const db = await getDB()
  const runId = `${result.skillId}-${result.startedAt}`
  await db.put('runs', { ...result, runId })
}

export async function getRunsForSkill(skillId: string): Promise<SkillRunResult[]> {
  const db = await getDB()
  const runs = await db.getAllFromIndex('runs', 'by-skillId', skillId)
  return runs.sort((a, b) => b.startedAt.localeCompare(a.startedAt))
}

export async function seedPresetsIfEmpty(presets: UserSkill[]): Promise<void> {
  const db = await getDB()
  const count = await db.count('skills')
  if (count > 0) return
  const tx = db.transaction('skills', 'readwrite')
  await Promise.all(presets.map((skill) => tx.store.put(skill)))
  await tx.done
}
