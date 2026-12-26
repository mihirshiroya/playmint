import {createParser} from '@openuidev/lang-core'
import {writeFileSync} from 'node:fs'
import {games} from '../src/games/index.ts'

// Compile the OpenUI board library once. Native and static clients need no parser.
const properties=Object.fromEntries(['rim','bed','tile','accent','motif'].map(k=>[k,{type:'string'}]))
const parser=createParser({$defs:{Board:{type:'object',properties,required:Object.keys(properties)}}},'Board')
const themes={}
function design(ids,source){
 const {root,meta}=parser.parse('root = '+source)
 if(!root||meta.errors.length||Object.keys(root.props).length!==5)throw Error(source)
 for(const id of ids.split(' '))themes[id]=root.props
}
design('checkers','Board("#422331","#603342","#FFE2B3","#FFB74D","walnut")')
design('four','Board("#141A65","#264ADC","#598DFF","#96D9FF","arcade")')
design('tic ultimate','Board("#29204D","#4933A2","#FFF9ED","#CEB6FF","candy")')
design('snakes','Board("#133D40","#30786B","#EDFFC9","#FFC641","jungle")')
design('ludo','Board("#20214F","#343C76","#FFFDF3","#FFCB32","rally")')
design('go','Board("#582E1C","#DA974F","#FFDE94","#91592B","bamboo")')
design('gomoku','Board("#49251B","#CE773A","#FFC57D","#381B19","cedar")')
design('sea','Board("#031E38","#064173","#147CA9","#66F9F2","radar")')
design('reversi','Board("#032F2A","#075542","#179F72","#ACFFAB","felt")')
design('dots','Board("#183387","#C7DCFF","#FFFEF6","#2560DB","paper")')
design('hex','Board("#121633","#202451","#F0ECFF","#9085FF","prism")')
design('havannah','Board("#43194E","#672480","#FFE2AA","#FFE547","honey")')
design('chinese','Board("#102C54","#113E70","#FFF0C5","#82FFF6","constellation")')
design('drift','Board("#18244A","#274878","#C5ECFF","#9CFFEA","ice")')
design('orbit','Board("#241447","#472869","#E7D3FF","#FFD861","orbit")')
design('flock','Board("#194773","#4297D0","#F2FEFF","#FFDF66","meadow")')
design('bloom','Board("#08332E","#185846","#B8EE8C","#FDFF67","leaf")')
design('pulse','Board("#082D47","#025B83","#7DE3EF","#CAF9FF","wave")')
design('market','Board("#29365C","#1F527B","#FFF4CF","#F9D558","ports")')
if(Object.keys(games).some(id=>!themes[id]))throw Error('Missing board theme')
writeFileSync('src/ui/palettes.json',JSON.stringify(themes,null,2)+'\n')
