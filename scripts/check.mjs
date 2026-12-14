import { readFileSync } from 'node:fs'
import { parseConfig } from '../src/config/schema.ts'

try {
  for (const file of new Set(['office.config.json', 'examples/caldwell-hq.json', process.env.OFFICE_CONFIG].filter(Boolean))) {
    const config = parseConfig(JSON.parse(readFileSync(file, 'utf8')), file)
    console.log(`${file}: ${config.departments.length} rooms, ${config.agents.length} desks`)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
