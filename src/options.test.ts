import {expect,it} from 'vitest'
import {defaults,validate} from './options.ts'

it('only restores known, correctly typed preferences and preserves explicit silence',()=>{
  for(const raw of [null,0,'x',{size:9,key:6,master:101,keys:-1,effects:'0',motion:0,unknown:true}])
    expect(validate(raw)).toEqual(defaults)
  expect(validate({keys:0,music:0,master:0,muted:true,translation:false})).toEqual({
    ...defaults,keys:0,music:0,master:0,translation:false
  })
})
