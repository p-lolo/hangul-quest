import {dictionary} from './vocabulary.ts'
export type Word = {ko:string, ja:string}

export const sets:Word[][] = [
  ['나무','가방','한국어','바다','우유'],
  ['사람','학교','물','친구','음식']
].map(course=>course.map(ko=>dictionary.get(ko)!))
