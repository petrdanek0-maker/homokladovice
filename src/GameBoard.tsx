
import './GameBoard.css'
import React from 'react'
import type { GameQuestion, GameRoomQuestion } from './rooms'
import { characters } from './characters'

const districts = [
  { name: 'Růžové předměstí', emoji: '💗', color: '#f7a8d0' },
  { name: 'Politické centrum', emoji: '🗳️', color: '#f5c451' },
  { name: 'Buzňácká čtvrť', emoji: '💰', color: '#77d79b' },
  { name: 'Čtvrť skandálů', emoji: '🍸', color: '#c69aff' },
  { name: 'Okrajová část Buzny', emoji: '🌈', color: '#83c9ff' },
]

type BoardSpace = {
  id: number
  district: number
  type: 'special' | 'question'
  title: string
}

const spaces: BoardSpace[] = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  district: Math.floor(i / 6),
  type: 'question',
  title: 'Otázkové políčko',
}))
const dicePipPositions: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}
type GameBoardPlayer = {
  user_id: string
  display_name: string
  character_id: string | null
  position: number
}

type GameBoardProps = {
  players: GameBoardPlayer[]
  currentUserId: string
  animatedPositions: Record<string, number>
  questions: GameQuestion[]
  roomQuestions: GameRoomQuestion[]
  diceResult: number | null
  onRollDice: () => void | Promise<void>
  voteStatus?: {
    active: boolean
    received: number
    expected: number
  }
}

export default function GameBoard({
  players,
  currentUserId,
  animatedPositions,
  questions,
  roomQuestions,
  voteStatus,
  onRollDice,
  diceResult,
}: GameBoardProps) {
  return (
    <div className="game-board">
      <div className="board-title">
        
      </div>
      {voteStatus?.active && (
  <div className="board-vote-status">
    <h3>🗳️ Ostatní právě hlasují!</h3>
    <p>
      Odevzdáno hlasů: {voteStatus.received} / {voteStatus.expected}
    </p>
  </div>
)}

      
<div className="village-board">
  <div className="village-center">
  
    <button
  className="center-dice-button"
  onClick={onRollDice}
  title="Hodit kostkou"
>
  {diceResult === null ? (
    <span className="dice-placeholder">🎲</span>
  ) : (
    <span className="dice-pips">
      {Array.from({ length: 9 }, (_, index) => (
        <span
          key={index}
          className={`dice-pip ${
            dicePipPositions[diceResult]?.includes(index) ? 'active' : ''
          }`}
        />
      ))}
    </span>
  )}
</button>
    
  
  </div>

  <div className="circular-track">
    {spaces.map((space) => {
      const angle = (space.id - 1) * 12 - 90
      const district = districts[space.district]

      return (
        <div
          key={space.id}
          className="board-space circular-space"
          style={{
            left: `${50 + 42 * Math.cos((angle * Math.PI) / 180)}%`,
            top: `${50 + 42 * Math.sin((angle * Math.PI) / 180)}%`,
            background: district.color,
          }}
          title={
            roomQuestions.find(
              (item) => item.space_number === space.id
            )?.question?.question_text ?? 'Otázka není přiřazena'
          }
        >
          {space.id}

          <div
  className={`player-pawns ${
    players.filter(
      (player) =>
        (animatedPositions[player.user_id] ?? player.position) ===
        space.id - 1
    ).length > 1
      ? 'multiple-pawns'
      : 'single-pawn'
  }`}
>
            {players
              .filter(
                (player) =>
                  (animatedPositions[player.user_id] ??
                    player.position) === space.id - 1
              )
              .map((player) => (
                <span
                  key={player.user_id}
                  className={`player-pawn ${
                    player.user_id === currentUserId ? 'my-pawn' : ''
                  }`}
                  title={player.display_name}
                >
                  {(() => {
  const character = characters.find(
    (c) => c.id === player.character_id
  )

  if (character?.image) {
    return (
      <img
        src={character.image}
        alt={character.name}
        className="pawn-portrait"
      />
    )
  }

  return character?.emoji ?? '🎭'
})()}
                </span>
              ))}
          </div>
        </div>
      )
    })}
  </div>
</div>
    </div>
  )
}