/**
 * Safe cleanup for duplicate/orphan dish images.
 *
 * - Finds dishes with multiple primary images; keeps the newest primary.
 * - Removes obsolete dish_images rows.
 * - Optionally removes Storage objects that are no longer referenced.
 * - NEVER deletes a storage object still referenced by any dish_images row.
 *
 * Usage:
 *   npx tsx scripts/cleanup-orphan-dish-images.ts
 *   npx tsx scripts/cleanup-orphan-dish-images.ts --delete-storage
 *   npx tsx scripts/cleanup-orphan-dish-images.ts --dry-run
 */
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { fileURLToPath } from 'node:url'

config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') })
config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env.local') })

const RESTAURANT_ID = 'a1111111-1111-4111-8111-111111111111'
const BUCKET = 'dish-images'
const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

const dryRun = process.argv.includes('--dry-run')
const deleteStorage = process.argv.includes('--delete-storage')

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or anon key)')
  process.exit(1)
}

const supabase = createClient(url, key, { auth: { persistSession: false } })

type ImgRow = {
  id: string
  dish_id: string
  storage_path: string | null
  public_url: string
  is_primary: boolean
  created_at: string
}

async function listAllStoragePaths(prefix: string): Promise<string[]> {
  const paths: string[] = []
  const queue = [prefix]

  while (queue.length) {
    const current = queue.pop()!
    const { data, error } = await supabase.storage.from(BUCKET).list(current, {
      limit: 1000,
      offset: 0,
    })
    if (error) {
      console.warn('Storage list failed for', current, error.message)
      continue
    }
    for (const entry of data || []) {
      const full = current ? `${current}/${entry.name}` : entry.name
      // Supabase folders often have null id / no metadata
      if (entry.id === null || entry.metadata == null) {
        queue.push(full)
      } else {
        paths.push(full)
      }
    }
  }

  return paths
}

async function main() {
  console.log(dryRun ? 'DRY RUN — no deletes will be performed' : 'LIVE RUN')
  console.log(deleteStorage ? 'Storage cleanup enabled' : 'Storage cleanup disabled (pass --delete-storage)')

  const { data: images, error } = await supabase
    .from('dish_images')
    .select('id, dish_id, storage_path, public_url, is_primary, created_at')
    .eq('restaurant_id', RESTAURANT_ID)
    .order('created_at', { ascending: false })

  if (error) throw error
  const rows = (images || []) as ImgRow[]

  const byDish = new Map<string, ImgRow[]>()
  for (const row of rows) {
    const list = byDish.get(row.dish_id) || []
    list.push(row)
    byDish.set(row.dish_id, list)
  }

  const toDelete: ImgRow[] = []

  for (const [, dishImages] of byDish) {
    const primaries = dishImages
      .filter((i) => i.is_primary)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))

    if (primaries.length <= 1) continue

    const keep = primaries[0]
    const obsoletePrimaries = primaries.slice(1)
    console.log(
      `Dish ${keep.dish_id}: ${primaries.length} primaries — keep ${keep.id}, remove ${obsoletePrimaries.length}`,
    )

    for (const obsolete of obsoletePrimaries) {
      // Prefer deleting obsolete duplicate primaries entirely for this cleanup.
      toDelete.push(obsolete)
    }
  }

  console.log(`\nPlanned row deletes: ${toDelete.length}`)

  const deletedPaths: string[] = []

  for (const row of toDelete) {
    console.log(`DELETE dish_images ${row.id} (${row.storage_path || 'no storage path'})`)
    if (dryRun) continue

    const { error: delErr } = await supabase.from('dish_images').delete().eq('id', row.id)
    if (delErr) {
      console.warn('  failed:', delErr.message)
      continue
    }

    if (deleteStorage && row.storage_path && !row.storage_path.startsWith('local:')) {
      // Confirm nothing else still references this path.
      const { data: refs } = await supabase
        .from('dish_images')
        .select('id')
        .eq('storage_path', row.storage_path)
        .limit(1)

      if (refs && refs.length > 0) {
        console.log(`  skip storage — still referenced by ${refs[0].id}`)
        continue
      }

      const { error: storageErr } = await supabase.storage.from(BUCKET).remove([row.storage_path])
      if (storageErr) {
        console.warn('  storage remove failed:', storageErr.message)
      } else {
        deletedPaths.push(row.storage_path)
        console.log(`  removed storage object ${row.storage_path}`)
      }
    }
  }

  if (deleteStorage && !dryRun) {
    const referenced = new Set(
      rows
        .filter((r) => r.storage_path && !r.storage_path.startsWith('local:') && !toDelete.some((d) => d.id === r.id))
        .map((r) => r.storage_path as string),
    )
    // Re-fetch after deletes for accurate reference set
    const { data: remaining } = await supabase
      .from('dish_images')
      .select('storage_path')
      .eq('restaurant_id', RESTAURANT_ID)
    const stillReferenced = new Set(
      (remaining || [])
        .map((r) => r.storage_path)
        .filter((p): p is string => Boolean(p) && !p.startsWith('local:')),
    )

    console.log('\nScanning storage for unreferenced objects…')
    const storagePaths = await listAllStoragePaths(RESTAURANT_ID)
    let orphanStorage = 0
    for (const storagePath of storagePaths) {
      if (stillReferenced.has(storagePath) || referenced.has(storagePath)) continue
      console.log(`ORPHAN STORAGE ${storagePath}`)
      orphanStorage++
      const { error: storageErr } = await supabase.storage.from(BUCKET).remove([storagePath])
      if (storageErr) console.warn('  failed:', storageErr.message)
      else deletedPaths.push(storagePath)
    }
    console.log(`Unreferenced storage objects removed: ${orphanStorage}`)
  } else if (deleteStorage && dryRun) {
    console.log('\n(dry-run) Would scan storage for unreferenced objects under restaurant prefix')
  }

  console.log('\nSummary')
  console.log(`  rows deleted: ${dryRun ? toDelete.length + ' (planned)' : toDelete.length}`)
  console.log(`  storage objects removed: ${deletedPaths.length}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
