const GRADES = ['A', 'B', 'C', 'D', 'E']

// How many results got each grade, always A to E in order; anything else is ignored
export function gradeCounts(results) {
  const counts = Object.fromEntries(GRADES.map((grade) => [grade, 0]))
  for (const { grade } of results) {
    if (GRADES.includes(grade)) counts[grade]++
  }
  return GRADES.map((grade) => ({ grade, count: counts[grade] }))
}
