import { neon } from '@neondatabase/serverless'

const sql = neon(process.env.DATABASE_URL)

export async function query(text, params) {
  return await sql.query(text, params)
}

// Runs [text, params] statements as one transaction in a single round trip; all or nothing
export async function transaction(statements) {
  return await sql.transaction(statements.map(([text, params]) => sql.query(text, params)))
}

export default sql
