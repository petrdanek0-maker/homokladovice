import peetImage from './assets/peet.webp'
import brendaImage from './assets/brenda.webp'
import mikyImage from './assets/miky.webp'
import clombovaImage from './assets/clombova.webp'
import nuninekImage from './assets/nuninek.webp'
import kyjaImage from './assets/kyja.webp'
import jesterkaImage from './assets/jesterka.webp'
export type GameCharacter = {
  id: string
  name: string
  nickname: string
  emoji: string
  image: string
  description: string
  ability: string
  weakness: string
}

export const characters: GameCharacter[] = [
  {
    id: 'peet',
    image: peetImage,
    name: 'Peet',
    nickname: 'Gurmán a organizátor',
    emoji: '🍣',
    description: 'Miluje dobré jídlo a má rád věci pod kontrolou.',
    ability: 'Gastronomická zastávka',
    weakness: 'Sushi pokušení'
  },
  {
    id: 'brenda',
    image: brendaImage,
    name: 'Brenda',
    nickname: 'Lingvistka',
    emoji: '🌍',
    description: 'Cestovatelka, která se domluví téměř s každým.',
    ability: 'Jazykový převod',
    weakness: 'Cestovatelský záchvat'
  },
  {
    id: 'clombova',
    	image: clombovaImage,
    name: 'Paní Clombová',
    nickname: 'Kuchařinka',
    emoji: '🍰',
    description: 'Věří, že každou situaci lze vyřešit domácím jídlem.',
    ability: 'Domácí dobroty',
    weakness: 'Kuchařský experiment'
  },
  {
    id: 'nuninek',
    image: nuninekImage,
    name: 'Ňunínek',
    nickname: 'Mašinfíra',
    emoji: '🚂',
    description: 'Železnice je jeho život a zpoždění jeho osud.',
    ability: 'Zelená na odjezd',
    weakness: 'Nečekané zpoždění'
  },
  {
    id: 'miky',
    image: mikyImage,
    name: 'Miky',
    nickname: 'Vesmírný cestovatel',
    emoji: '🚀',
    description: 'Má hlavu v oblacích a oči na hvězdách.',
    ability: 'Vesmírná navigace',
    weakness: 'Pivní kometa'
  },
  {
    id: 'ing-kyja',
    image: kyjaImage,
    name: 'Ing. Kýja',
    nickname: 'Trošku pije',
    emoji: '🥂',
    description: 'Dokáže naplánovat téměř všechno. Skoro.',
    ability: 'Projektový posun',
    weakness: 'Ještě jednu?'
  },
  {
    id: 'jesterka',
    image: jesterkaImage,
    name: 'Ještěrka',
    nickname: 'Všechno na háku',
    emoji: '🦎',
    description: 'Nic ji nerozhází. A když ano, nedá to najevo.',
    ability: 'Všechno na háku',
    weakness: 'Trochu moc upřímná'
  },
  {
    id: 'custom',
    image: '',
    name: 'Vlastní obyvatel',
    nickname: 'Vytvoř si vlastní postavu',
    emoji: '🎨',
    description: 'Vymysli si vlastního obyvatele Homokládovic.',
    ability: 'Vlastní schopnost',
    weakness: 'Vlastní slabina'
  }
]
