import {createRequire} from 'node:module';
import path from 'node:path';
import {Engine} from './engine.js';

export const inject=['typert'];
export function apply(ctx){
  const engine=new Engine();
  ctx.effect(()=>()=>engine.close());
  try {
    // Resolve the host's validator in link: installations.
    const {z}=createRequire(path.resolve(process.argv[1]))('zod');
    const id=z.string().regex(/^[a-f0-9]{32}$/);
    const voice=z.string().regex(/^(?:aska|(?:gsv-)?[a-f0-9]{32}|win-[a-f0-9]{24})$/);
    const request=z.discriminatedUnion('op',[
      z.object({op:z.literal('voices')}),
      z.object({op:z.literal('environment'),rescan:z.boolean().optional()}),
      z.object({op:z.literal('setupStatus')}).strict(),
      z.object({op:z.literal('setup'),action:z.enum(['folder','link','install','reset']),
        components:z.array(z.enum(['gsv','translate','listen'])).max(3).optional(),
        device:z.enum(['auto','cpu']).optional()}).strict(),
      z.object({op:z.literal('import'),kind:z.enum(['auto','gsv']).optional(),
        prompt:z.string().max(240).optional(),promptLang:z.enum(['auto','zh','ja']).optional()}),
      z.object({op:z.literal('release')}),
      z.object({op:z.literal('speak'),id,voice:voice.optional(),text:z.string().trim().min(1).max(96),
        tone:z.enum(['auto','natural','bright','soft','curious','playful','pout','firm','surprise','shy','angry']),
        strength:z.number().int().min(1).max(3).optional(),
        position:z.enum(['first','middle','last','single']).optional(),
        following:z.string().max(96).optional(),lang:z.enum(['zh','ja','zh-ja'])}),
      z.object({op:z.literal('hear'),id,audio:z.string().min(6400).max(960000).regex(/^[A-Za-z0-9+/]+={0,2}$/)}),
      z.object({op:z.literal('next'),id}),
      z.object({op:z.literal('stop'),id})
    ]);
    const result=z.object({done:z.boolean().optional(),audio:z.string().optional(),text:z.string().optional(),
      error:z.string().optional(),phase:z.string().optional(),translation:z.string().optional()});
    const service={exchange:r=>engine.request(request.parse(r))};
    const namespace='askaVoice', pkg='dsh-aska-voice';
    Object.defineProperty(service,'typertRemote',{value:{service,serviceKey:namespace,namespace}});
    ctx.provide(namespace,service);
    const codec=(key,schema)=>({typeSymbol:pkg+'#'+key,mode:'strict',schema,create:()=>schema});
    const release=ctx.typert.register({package:pkg,face:'host',schemas:[],invocations:[{
      id:pkg+'#askaVoice/exchange',service:namespace,namespace,method:'exchange',
      invocation:{kind:'direct'},parameters:[{name:'request',wire:'request',source:'json',codec:codec('Request',request)}],
      result:codec('Result',result)
    }]});
    ctx.effect(()=>()=>release());
  } catch(e){
    console.warn('[ASKA] 语音插件未加载：', e.message);
  }
}
