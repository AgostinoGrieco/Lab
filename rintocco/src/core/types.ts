import type { Tower } from './tower.ts'

export type BellKind =
  | 'plain' | 'big' | 'gold' | 'cow' | 'cluster' | 'hermit' | 'vane' | 'choir' | 'hour'
  | 'silver' | 'crystal' | 'echo' | 'fork' | 'twin' | 'alarm' | 'musicbox' | 'chimes'
  | 'bowl' | 'gong' | 'cracked' | 'pendulum'

export type CharmId =
  | 'wind' | 'octave' | 'unison' | 'staircase' | 'firstrope' | 'lastrope' | 'fullhouse'
  | 'lows' | 'highs' | 'space' | 'crowd' | 'steady' | 'craft' | 'summit' | 'cellar'
  | 'valley' | 'overture' | 'nocturne' | 'collector' | 'marathon' | 'thrift' | 'descent'
  | 'twins' | 'solo'

export type OmenId = 'fog' | 'frost' | 'crows' | 'brokenrope' | 'icytop' | 'stiff' | 'upside' | 'hush'

export interface Bell {
  id: number
  kind: BellKind
  /** 1..5: più è alto, più il suono è acuto. */
  note: number
  /** Valore guadagnato per sempre (campanaccio). */
  grown: number
  /** Rintocchi fatti in tutta la partita (campana crepata). */
  rings: number
}

/** Tutto ciò che serve per calcolare un rintocco. */
export interface Scene {
  tower: Tower
  slots: (Bell | null)[]
  charms: CharmId[]
  omen: OmenId | null
  /** Numero gelato dal gelo. */
  frozen: number
  /** Ganci muti per i corvi. */
  crows: number[]
  /** Ora in corso, da 1. */
  hour: number
  /** Quante corde sono già state tirate in quest'ora. */
  pulled: number
  /** Mosse rimaste. */
  moves: number
  bronze: number
}

export interface Ring {
  /** Istante in passi: 1 passo = la distanza fra due ganci vicini. */
  t: number
  hook: number
  /** Gancio da cui arriva il suono; negativo = corda -(r+1). */
  from: number
  voice: number
  /** Numero suonato; 6 = diapason. */
  note: number
  climb: boolean
  gain: number
  /** Totali subito dopo questo rintocco. */
  sum: number
  mult: number
  /** Quanto è cambiato il moltiplicatore, oltre alla salita. */
  plus: number
  times: number
  /** Talismani che sono scattati qui. */
  charms: CharmId[]
  /** Rintocco ripetuto (eco, ouverture…). */
  again: boolean
}

export interface Pull {
  rope: number
  rings: Ring[]
  sum: number
  mult: number
  score: number
  /** Quante campane diverse hanno suonato. */
  bells: number
  kinds: BellKind[]
  /** Ora in cui è stata tirata e se ha superato il traguardo: li scrive la partita. */
  hour: number
  cleared: boolean
  /** Talismani scattati alla fine. */
  endCharms: { id: CharmId; plus: number; times: number }[]
  /** Cambi permanenti da applicare alle campane, per id. */
  grown: Map<number, number>
  rung: Map<number, number>
  broken: number[]
  /** Dove il suono si è spento: serve per disegnare l'ultimo cerchio. */
  tails: { hook: number; reach: number; t: number }[]
}
