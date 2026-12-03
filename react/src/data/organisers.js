import insukLogo from '../assets/organisers/logo-insuk-white.svg'
import itukLogo from '../assets/organisers/logo-ituk-white.svg'
import taltechLogo from '../assets/organisers/taltech_logo_valge.png'
import aLeCoqLogo from '../assets/sponsors/A_Le_Coq_white.png'
import anoraLogo from '../assets/sponsors/anora_white.svg'
import nobeLogo from '../assets/sponsors/nobe_white_cropped.png'
import redbullLogo from '../assets/sponsors/redbull_text_white_cropped.png'

export const ORGANISERS = [
  { src: taltechLogo, alt: 'TalTech', width: 36, height: 20 },
  {
    src: itukLogo,
    alt: 'ITÜK',
    width: 80,
    height: 20,
    socials: { instagram: 'https://www.instagram.com/ituk.taltech/', linktree: 'https://linktr.ee/ituk.taltech' },
  },
  {
    src: insukLogo,
    alt: 'INSÜK',
    width: 95,
    height: 20,
    socials: { instagram: 'https://www.instagram.com/insenerid/', linktree: 'https://linktr.ee/insenerid' },
  },
]

export const SPONSORS = [
  { src: anoraLogo, alt: 'Anora', width: 103, height: 20 },
  { src: aLeCoqLogo, alt: 'A. Le Coq', width: 54, height: 20 },
  { src: nobeLogo, alt: 'Nobe', width: 81, height: 20 },
  { src: redbullLogo, alt: 'Red Bull', width: 58, height: 20 },
]
