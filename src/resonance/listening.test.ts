import {it,expect,vi,afterEach} from 'vitest'
import {lead,written,history,logKey,record,band} from './listening.ts'
import {split} from '../guided.ts'
import {lines} from './lines.ts'
const row={mode:1,heard:1,help:0,typos:1,ms:690}
afterEach(()=>vi.unstubAllGlobals())
it('keeps unseen finals private and handles doubled initials',()=>{
 expect(lead('보자꾸나.')).toBe('ㅂㅈㄲㄴ.')
 expect(written('일본',1)).toBe('ㅇ')
 expect(written('일본',2)).toBe('이')
 for(const [s] of Object.values(lines))expect(written(s,split(s).code.length)).toBe(s.replace(/[.,!?]/g,''))
})
it('separates recall from support and typing errors',()=>{
 expect(band(row)).toBe('初回で完成')
 expect(band({...row,heard:2})).toBe('再聴で完成')
 expect(band({...row,help:2})).toBe('支援あり')
 expect(band({...row,mode:0})).toBe('答えを見て練習')
 expect(band({...row,help:4})).toBe('答えを見て練習')
})
it('protects invalid history and keeps at most 500 attempts away from mastery',()=>{
 let raw='{}'
 const setItem=vi.fn((k:string,v:string)=>{expect(k).toBe(logKey);raw=v})
 vi.stubGlobal('localStorage',{getItem:()=>raw,setItem})
 expect(()=>record(row)).toThrow()
 expect(setItem).not.toHaveBeenCalled()
 raw=JSON.stringify(Array(500).fill(row))
 record({...row,heard:3})
 expect(history()).toHaveLength(500)
 expect(history().at(-1)?.heard).toBe(3)
})
