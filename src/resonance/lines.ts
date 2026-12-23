export const lines={
 lesson:['저는 일본 사람입니다.','私は日本人です。'],
 opening:['좋아, 가자! 내 마법을 보여 줄게!','よし、行こう！ 私の魔法を見せてあげる！'],
 teacher:['오늘도 차근차근 연습해 보자꾸나.','今日も一歩ずつ練習しよう。'],
 spell:['별빛의 힘을 모아!','星の力を集めて！'],
 victory:['해냈어! 다음 역으로 가자!','やった！ 次の駅へ行こう！'],
 encouragement:['괜찮아. 한 번 더 들어 보자.','大丈夫。もう一度聞いてみよう。']
} as const
export type Role=Exclude<keyof typeof lines,'lesson'>
export type Clip={ko:string,ja:string,file:string,trimDb?:number,role?:Role,listening?:boolean}
export const normalize=(s:string)=>s.normalize('NFC').trim().replace(/\s+/g,' ')
