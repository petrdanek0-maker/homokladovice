
import { useEffect, useRef, useState } from 'react'
import './App.css'
import GameBoard from './GameBoard'
import { characters } from './characters'
import {
  createRoom as createOnlineRoom,
  joinRoom as joinOnlineRoom,
  getRoomPlayers,
  getRoomHost,
  getRoomStatus,
  subscribeToRoom,
  selectCharacter,
  setPlayerReady,
    startGame,
  returnToLobby,
  movePlayer,
  getCurrentTurnIndex,
  setCurrentTurnIndex as advanceTurn,
  type GamePlayer,
  changeBuznaky,
changeVotes,
transferBuznaky,
 startFinalTrading,
getGameQuestions,
  getRoomQuestions,
  getTradingDeadline,
createGameQuestion,
type GameQuestion,
deleteGameQuestion,
updateGameQuestion,
saveGameState,
getSavedGameState,
getPlayerVote,
leaveRoom,
setRoomStatus,
} from './rooms'
import { ensureAnonymousSession } from './auth'
import { supabase } from './supabase'
import { gameEvents, isEventSpace } from './events'
import type { GameRoomQuestion } from './rooms'


type Page = 'home' | 'create' | 'join' | 'rules' | 'lobby' | 'characters' | 'game' | 'questions'

function App() {
  console.log('APP SE RENDERUJE')
  const [page, setPage] = useState<Page>('home')
  const [returnedToLobby, setReturnedToLobby] = useState(false)
  const [playerName, setPlayerName] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [activeRoom, setActiveRoom] = useState('')
 const [rounds, setRounds] = useState<3 | 5>(3)
  const [copied, setCopied] = useState(false)
  const [roomId, setRoomId] = useState('')
  const [players, setPlayers] = useState<GamePlayer[]>([])
const [gamePhase, setGamePhase] = useState<'playing' | 'final_trading' | 'finished'>('playing')
const [winnerId, setWinnerId] = useState<string | null>(null)
const [giftTargetId, setGiftTargetId] = useState('')
const [giftAmount, setGiftAmount] = useState(1)
const [exchangeAmount, setExchangeAmount] = useState(2)
const [tradeMessage, setTradeMessage] = useState('')
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0)
  const [selectedCharacter, setSelectedCharacter] = useState('')
  const [currentUserId, setCurrentUserId] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [questionType, setQuestionType] = useState<'yes_no' | 'open'>('open')
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null)
  const [editingQuestionText, setEditingQuestionText] = useState('')
  const [editingQuestionType, setEditingQuestionType] = useState<'yes_no' | 'open'>('open')
  const [myQuestions, setMyQuestions] = useState<GameQuestion[]>([])
  const [gameQuestions, setGameQuestions] = useState<GameQuestion[]>([])
  const [roomQuestions, setRoomQuestions] = useState<GameRoomQuestion[]>([])
  const [activeQuestion, setActiveQuestion] = useState<GameQuestion | null>(null)
  const [answerText, setAnswerText] = useState('')
 const [questionPhase, setQuestionPhase] = useState<
  'answer' | 'voting' | 'results' | null
>('answer')
const [submittedAnswerId, setSubmittedAnswerId] = useState<string | null>(null)
const [submittedAnswerText, setSubmittedAnswerText] = useState('')
const [submittedQuestionText, setSubmittedQuestionText] = useState('')
const [sharedQuestionText, setSharedQuestionText] = useState('')
const [sharedAnswerText, setSharedAnswerText] = useState('')
const [answererId, setAnswererId] = useState<string | null>(null)
const [voteRating, setVoteRating] = useState<number | null>(null)
const [hasVoted, setHasVoted] = useState(false)
const [votesReceived, setVotesReceived] = useState(0)
const [voteTotal, setVoteTotal] = useState(0)
  const [questionsLoading, setQuestionsLoading] = useState(false)
  const [tradingSecondsLeft, setTradingSecondsLeft] = useState(60)
const [tradingDeadline, setTradingDeadline] = useState<string | null>(null)
  const [questionSaving, setQuestionSaving] = useState(false)
  const [questionsError, setQuestionsError] = useState('')
  const [questionsSuccess, setQuestionsSuccess] = useState('')
  const [readyLoading, setReadyLoading] = useState(false)
  const [roomHostId, setRoomHostId] = useState('')
  const [startLoading, setStartLoading] = useState(false)
  const [diceResult, setDiceResult] = useState<number | null>(null)
  const [animatedPositions, setAnimatedPositions] = useState<Record<string, number>>({})
  const [diceLoading, setDiceLoading] = useState(false)
  const [movementChannel, setMovementChannel] = useState<any>(null)
  const [activeEvent, setActiveEvent] = useState<{
  title: string
  description: string
  amount: number
} | null>(null)

  const inviteLink = `${window.location.origin}?room=${activeRoom}`
  useEffect(() => {
  const params = new URLSearchParams(window.location.search)
  const invitedRoom = params.get('room')

  if (invitedRoom) {
    setRoomCode(invitedRoom.toUpperCase())
    setPage('join')
  }
}, [])


useEffect(() => {
  if (!roomId || gamePhase !== 'final_trading') return

  let active = true
  let timer: ReturnType<typeof setInterval> | undefined

  const loadDeadline = async () => {
    try {
      const deadline = await getTradingDeadline(roomId)

      if (!active || !deadline) return

      setTradingDeadline(deadline)

      const updateTimer = () => {
        const remaining = Math.max(
          0,
          Math.ceil(
            (new Date(deadline).getTime() - Date.now()) / 1000
          )
        )

        setTradingSecondsLeft(remaining)

        if (remaining <= 0 && timer) {
          clearInterval(timer)
        }
      }

      updateTimer()
      timer = setInterval(updateTimer, 1000)
    } catch (error) {
      console.error('Načtení odpočtu:', error)
    }
  }

  loadDeadline()

  return () => {
    active = false
    if (timer) clearInterval(timer)
  }
}, [roomId, gamePhase])

useEffect(() => {
  const savedUserId = sessionStorage.getItem('game_user_id')
  const savedRoomId = sessionStorage.getItem('game_room_id')

  if (!savedUserId || !savedRoomId) return
  const userId = savedUserId
const roomId = savedRoomId

  async function restoreRoom() {
    try {
      const user = await ensureAnonymousSession()

      if (user.id !== savedUserId) {
        console.warn('Uložená herní relace neodpovídá přihlášenému uživateli.')
        return
      }

      const [roomPlayers, roomStatus, turnIndex, hostId] = await Promise.all([
       getRoomPlayers(roomId),
getRoomStatus(roomId),
getCurrentTurnIndex(roomId),
getRoomHost(roomId),
      ])

      const me = roomPlayers.find(p => p.user_id === savedUserId)
      if (!me) return

      setCurrentUserId(userId)
      setRoomId(roomId)
      setPlayers(roomPlayers)
      setCurrentTurnIndex(turnIndex)
      setRoomHostId(hostId)
      const { data: roomData, error: roomError } = await supabase
  .from('game_rooms')
  .select('room_code')
  .eq('id', savedRoomId)
  .single()

if (roomError) throw roomError

setActiveRoom(roomData.room_code)
setRoomCode(roomData.room_code)
      setPage(roomStatus === 'playing' ? 'game' : 'lobby')
    } catch (error) {
      console.error('Obnovení místnosti selhalo:', error)
    }
  }

  restoreRoom()
}, [])

 
async function createRoom() {
  if (!playerName.trim()) return


  console.log('KLIKNUTÍ NA VYTVOŘIT MÍSTNOST')

  setLoading(true)
  setErrorMessage('')

  try {
    const user = await ensureAnonymousSession()
   const room = await createOnlineRoom(playerName, rounds)
console.log('VYTVOŘENÍ MÍSTNOSTI – ÚSPĚCH')

    setCurrentUserId(user.id)
setRoomId(room.id)

sessionStorage.setItem('game_user_id', user.id)
sessionStorage.setItem('game_room_id', room.id)
    const hostId = await getRoomHost(room.id)
    setRoomHostId(hostId)
    setActiveRoom(room.room_code)
    setRoomCode(room.room_code)

    const roomPlayers = await getRoomPlayers(room.id)
    setPlayers(roomPlayers)

    setPage('lobby')
  } catch (error) {
    console.error('CHYBA VYTVOŘENÍ MÍSTNOSTI:', error)
    setErrorMessage(
      error instanceof Error ? error.message : 'Nepodařilo se vytvořit místnost.'
    )
  } finally {
    setLoading(false)
  }
}

async function joinRoom() {
  if (!playerName.trim() || !roomCode.trim()) return

  setLoading(true)
  setErrorMessage('')

  try {
    const user = await ensureAnonymousSession()
    const room = await joinOnlineRoom(roomCode, playerName)

    setCurrentUserId(user.id)
    setRoomId(room.room_id)
    sessionStorage.setItem('game_user_id', user.id)
sessionStorage.setItem('game_room_id', room.room_id)
    
sessionStorage.setItem
    const hostId = await getRoomHost(room.room_id)
    setRoomHostId(hostId)
    setActiveRoom(room.room_code)
    setRounds(room.rounds)

    const roomPlayers = await getRoomPlayers(room.room_id)
    setPlayers(roomPlayers)

    setPage('lobby')
  } catch (error) {
    setErrorMessage(
      error instanceof Error ? error.message : 'Nepodařilo se připojit ke hře.'
    )
  } finally {
    setLoading(false)
  }
}
async function handleStartGame() {
  if (!roomId || !currentUserId) return

  if (currentUserId !== roomHostId) {
    setErrorMessage('Hru může spustit pouze hostitel.')
    return
  }

  if (players.length < 2) {
    setErrorMessage('Ke spuštění potřebujete alespoň 2 hráče.')
    return
  }

  const everyoneReady = players.every(
    (player) => player.is_ready && player.character_id
  )

  if (!everyoneReady) {
    setErrorMessage('Všichni hráči musí mít postavu a být připraveni.')
    return
  }

  try {
  setStartLoading(true)
  setErrorMessage('')



  await startGame(roomId)
  setPage('game')
  } catch (error) {
    setErrorMessage(
      error instanceof Error ? error.message : 'Hru se nepodařilo spustit.'
    )
  } finally {
    setStartLoading(false)
  }
}

function animatePlayer(
  userId: string,
  targetPosition: number,
  startOverride?: number
): Promise<void> {
  const player = players.find((p) => p.user_id === userId)

  const startPosition =
    startOverride ??
    animatedPositions[userId] ??
    player?.position ??
    0

  const distance = (targetPosition - startPosition + 30) % 30

  if (distance === 0) {
    setAnimatedPositions((previous) => ({
      ...previous,
      [userId]: targetPosition,
    }))
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    let step = 0

    function moveStep() {
      step++

      const nextPosition = (startPosition + step) % 30

      setAnimatedPositions((previous) => ({
        ...previous,
        [userId]: nextPosition,
      }))

      if (step < distance) {
        setTimeout(moveStep, 350)
      } else {
        resolve()
      }
    }

    setAnimatedPositions((previous) => ({
      ...previous,
      [userId]: startPosition,
    }))

    setTimeout(moveStep, 350)
  })
}
const animatePlayerRef = useRef(animatePlayer)

animatePlayerRef.current = animatePlayer
useEffect(() => {
  if (!roomId || page !== 'game') return

  const channel = supabase.channel(`movement-${roomId}`, {
    config: {
      broadcast: {
        self: false,
      },
    },
  })

  channel
    .on('broadcast', { event: 'pawn-move' }, ({ payload }) => {
      if (!payload?.userId || typeof payload.targetPosition !== 'number') {
        return
      }

      animatePlayerRef.current(
  payload.userId,
  payload.targetPosition
)
    })
        .on('broadcast', { event: 'answer-submitted' }, ({ payload }) => {
          console.log('ANSWER SUBMITTED RECEIVED:', payload)
  if (!payload?.answerId || !payload?.answerText || !payload?.answererId) return

  setSubmittedAnswerId(payload.answerId)
  setAnswererId(payload.answererId)
  setSubmittedAnswerText(payload.answerText)
  setSubmittedQuestionText(payload.questionText)
setSharedQuestionText(payload.questionText)
setSharedAnswerText(payload.answerText)
  setQuestionPhase('voting')
  setHasVoted(false)
  setVoteRating(null)
})
.on('broadcast', { event: 'vote-submitted' }, async ({ payload }) => {
  console.log('VOTE SUBMITTED RECEIVED:', payload)
  if (!payload?.answerId) return

  const { data, error } = await supabase.rpc(
    'get_answer_vote_result',
    { p_answer_id: payload.answerId }
  )
  console.log('CREATE ROOM ERROR:', error)

  if (error) {
    console.error('Nepodařilo se načíst stav hlasování:', error)
    return
  }

  const result = data?.[0]
  if (!result) return

  setVotesReceived(result.voters_count)
  setVoteTotal(result.total_votes)

if (result.voting_complete) {
  setQuestionPhase('results')
  await saveGameState(roomId, {
  questionPhase: 'results',
  activeQuestionId: null,
  submittedAnswerId: payload.answerId,
  submittedAnswerText,
  submittedQuestionText,
  answererId,
})

await saveGameState(roomId, {
  questionPhase: null,
  activeQuestionId: null,
  submittedAnswerId: null,
  submittedAnswerText: '',
  submittedQuestionText: '',
  answererId: null,
})

  setTimeout(async () => {
    setQuestionPhase(null)
    setSubmittedAnswerId(null)
    setAnswererId(null)
    setHasVoted(false)
    setVoteRating(null)
    setVotesReceived(0)
    setVoteTotal(0)
  }, 3000)
}
})
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setMovementChannel(channel)
      }
    })

  return () => {
    setMovementChannel(null)
    supabase.removeChannel(channel)
  }

}, [roomId, page])

async function handleSubmitVote() {
  if (!submittedAnswerId || !currentUserId || voteRating === null || !roomId) return
  if (answererId === currentUserId) return

  try {
    const { error } = await supabase.rpc('cast_election_votes', {
      p_answer_id: submittedAnswerId,
      p_rating: voteRating,
    })

   if (error) throw error

setHasVoted(true)

const { data: resultData, error: resultError } = await supabase.rpc(
  'get_answer_vote_result',
  { p_answer_id: submittedAnswerId }
)

if (resultError) throw resultError

if (resultData?.[0]) {
  const result = resultData[0]

  setVoteTotal(result.total_votes)
  setVotesReceived(result.voters_count)

  if (result.voting_complete) {
    setQuestionPhase('results')
    await saveGameState(roomId, {
  questionPhase: 'results',
  activeQuestionId: null,
  submittedAnswerId,
  submittedAnswerText,
  submittedQuestionText,
  answererId,
})

  }
}
if (movementChannel) {
  await movementChannel.send({
    type: 'broadcast',
    event: 'vote-submitted',
    payload: {
      answerId: submittedAnswerId,
      voterId: currentUserId,
    },
  })
}
setVoteRating(null)
setErrorMessage('')
  } catch (error) {
    setErrorMessage(
      error instanceof Error ? error.message : 'Hlas se nepodařilo uložit.'
    )

  }
}
async function handleSubmitAnswer() {
  if (!roomId || !currentUserId || !activeQuestion || !answerText.trim()) {
    return
  }

  try {
    const { data, error } = await supabase
  .from('game_answers')
  .insert({
    question_id: activeQuestion.id,
    room_id: roomId,
    user_id: currentUserId,
    answer_text: answerText.trim(),
  })
  .select('id')
  .single()

if (error) throw error

setSubmittedAnswerId(data.id)
setSubmittedQuestionText(activeQuestion.question_text)
setSharedQuestionText(activeQuestion.question_text)
setSubmittedAnswerText(answerText.trim())
setSharedAnswerText(answerText.trim())
setAnswererId(currentUserId)
if (movementChannel) {
  await movementChannel.send({
    type: 'broadcast',
    event: 'answer-submitted',
    payload: {
      answerId: data.id,
      questionId: activeQuestion.id,
      answerText: answerText.trim(),
      answererId: currentUserId,
      questionText: activeQuestion.question_text,
    },
  })
}


setQuestionPhase('voting')
await saveGameState(roomId, {
  questionPhase: 'voting',
  activeQuestionId: activeQuestion.id,
  submittedAnswerId: data.id,
  submittedAnswerText: answerText.trim(),
  submittedQuestionText: activeQuestion.question_text,
  answererId: currentUserId,
})
setActiveQuestion(null)
setAnswerText('')
setErrorMessage('')
  } catch (error) {
    setErrorMessage(
      error instanceof Error
        ? error.message
        : 'Odpověď se nepodařilo uložit.'
    )
  }
}
async function handleLeaveGame() {
  if (!roomId || !currentUserId) return

  const potvrzeni = window.confirm('Opravdu chceš opustit místnost?')
  if (!potvrzeni) return

  try {
    await leaveRoom(roomId, currentUserId)

    sessionStorage.removeItem('game_user_id')
    sessionStorage.removeItem('game_room_id')

    setRoomId('')
    setCurrentUserId('')
    setPlayers([])
    setActiveQuestion(null)
    setQuestionPhase(null)
    setSubmittedAnswerId(null)
    setPage('home')
  } catch (error) {
    console.error('Odchod z místnosti se nepodařil:', error)
    alert('Nepodařilo se opustit místnost.')
  }
}

async function handleBuyVotes() {
  if (!roomId || !currentUserId) return

  const me = players.find(p => p.user_id === currentUserId)
  const amount = exchangeAmount

  if (!me || amount < 2 || amount % 2 !== 0) {
    setTradeMessage('Směňovat lze pouze sudý počet Buzňáků.')
    return
  }

  if ((me.buznaky ?? 0) < amount) {
    setTradeMessage('Nemáš tolik Buzňáků.')
    return
  }

  try {
    await changeBuznaky(roomId, currentUserId, -amount)
    await changeVotes(roomId, currentUserId, amount / 2)

    const updatedPlayers = await getRoomPlayers(roomId)
    setPlayers(updatedPlayers)

    setTradeMessage(`🗳️ Směnil jsi ${amount} Buzňáků za ${amount / 2} hlasů!`)
  } catch (error) {
    console.error(error)
    setTradeMessage('Obchod se nepodařil.')
  }
}

async function handleGiftBuznaky() {
  if (!roomId || !currentUserId || !giftTargetId) {
    setTradeMessage('Vyber hráče, kterému chceš darovat Buzňáky.')
    return
  }

  if (giftTargetId === currentUserId) {
    setTradeMessage('Nemůžeš darovat Buzňáky sám sobě.')
    return
  }

  const me = players.find(p => p.user_id === currentUserId)

  if (!me || giftAmount < 1 || !Number.isInteger(giftAmount)) {
    setTradeMessage('Zadej platnou částku.')
    return
  }

  if ((me.buznaky ?? 0) < giftAmount) {
    setTradeMessage('Nemáš dostatek Buzňáků.')
    return
  }

  try {
    await transferBuznaky(roomId, giftTargetId, giftAmount)

    const updatedPlayers = await getRoomPlayers(roomId)
    setPlayers(updatedPlayers)

    setTradeMessage('🎁 Buzňáky byly úspěšně darovány!')
  } catch (error) {
    console.error('Darování Buzňáků:', error)
    setTradeMessage(
      error instanceof Error
        ? error.message
        : 'Darování se nepodařilo.'
    )
  }
}

async function handleFinishTrading() {
  if (!roomId) return

  try {
    const finalPlayers = await getRoomPlayers(roomId)

    if (!finalPlayers.length) {
      setTradeMessage('Nepodařilo se načíst hráče.')
      return
    }

    // Nejvyšší počet hlasů
    const maxVotes = Math.max(...finalPlayers.map(p => p.votes ?? 0))
    let candidates = finalPlayers.filter(p => (p.votes ?? 0) === maxVotes)

    // Při shodě rozhodují Buzňáky
    if (candidates.length > 1) {
      const maxBuznaky = Math.max(...candidates.map(p => p.buznaky ?? 0))
      candidates = candidates.filter(p => (p.buznaky ?? 0) === maxBuznaky)
    }

    // Při úplné shodě náhodný los
    const winner = candidates[Math.floor(Math.random() * candidates.length)]

    await saveGameState(roomId, {
      questionPhase: null,
      activeQuestionId: null,
      submittedAnswerId: null,
      submittedAnswerText: '',
      submittedQuestionText: '',
      answererId: null,
      gamePhase: 'finished',
      winnerId: winner.user_id,
    })

    await setRoomStatus(roomId, 'finished')

    const { error } = await supabase
      .from('game_rooms')
      .update({ winner_id: winner.user_id })
      .eq('id', roomId)

    if (error) throw error

    setPlayers(finalPlayers)
    setWinnerId(winner.user_id)
    setGamePhase('finished')
    setTradeMessage(`🏆 Starostou se stal vítěz!`)
  } catch (error) {
    console.error(error)
    setTradeMessage('Vyhodnocení voleb se nepodařilo.')
  }
}

async function handleRollDice() {
 if (gamePhase === 'finished') {
  setErrorMessage('🏆 Volby již skončily! Starosta byl zvolen.')
  return
}

if (gamePhase === 'final_trading') {
  setErrorMessage('🏛️ Probíhá závěrečné obchodování. Už nelze házet kostkou.')
  return
}
  if (!roomId || !currentUserId || diceLoading) return

  const me = players.find(
    (player) => player.user_id === currentUserId
  )

  if (!me) return

  const currentPlayer = players[currentTurnIndex]
const savedState = await getSavedGameState(roomId)

if (savedState?.gamePhase === 'final_trading') {
  setErrorMessage('🏛️ Hra je ve finálním obchodování!')
  return
}
  if (!currentPlayer || currentPlayer.user_id !== currentUserId) {
    setErrorMessage('Teď není tvůj tah! 🎲')
    return
  }

  try {
    setDiceLoading(true)
    setErrorMessage('')

    const roll = Math.floor(Math.random() * 6) + 1
    setDiceResult(roll)

    const fromPosition = me.position
    const newPosition = (fromPosition + roll) % 30
    let rolledEvent = null

    let pendingEvent: {
  title: string
  description: string
  amount: number
} | null = null

if (isEventSpace(newPosition)) {
  rolledEvent =
    gameEvents[Math.floor(Math.random() * gameEvents.length)]

  if (rolledEvent.effect.type === 'money') {
    await changeBuznaky(
      roomId,
      currentUserId,
      rolledEvent.effect.amount
    )
  }

  pendingEvent = {
  title: rolledEvent.title,
  description: rolledEvent.description,
  amount: rolledEvent.effect.amount,
}
} else {
  setActiveEvent(null)
}

    // Animace na vlastním zařízení
    await animatePlayer(currentUserId, newPosition, fromPosition)

if (pendingEvent) {
  setActiveEvent(pendingEvent)
}

    // Nejdříve uložíme novou pozici do databáze
    await movePlayer(roomId, currentUserId, newPosition)
    const updatedPlayer = (await getRoomPlayers(roomId)).find(
  (player) => player.user_id === currentUserId
)

console.log('Dokončená kola:', updatedPlayer?.laps_completed)
if (updatedPlayer && updatedPlayer.laps_completed >= rounds) {
  await startFinalTrading(roomId)

  setErrorMessage('🏛️ Hra skončila! Začíná závěrečné obchodování.')
}

    // Až po úspěšném zápisu informujeme ostatní
    if (movementChannel) {
      await movementChannel.send({
        type: 'broadcast',
        event: 'pawn-move',
        payload: {
          userId: currentUserId,
          fromPosition,
          targetPosition: newPosition,
        },
      })
    }

    if (updatedPlayer && updatedPlayer.laps_completed >= rounds) {
  await setRoomStatus(roomId, 'final_trading')

  const finalPlayers = await getRoomPlayers(roomId)
  setPlayers(finalPlayers)
  setGamePhase('final_trading')
  setPage('game')
  return
}
    const updatedPlayers = await getRoomPlayers(roomId)
    setPlayers(updatedPlayers)
    if (!isEventSpace(newPosition)) {
  const landedQuestion = roomQuestions.find(
    (item) => item.space_number === newPosition + 1
  )
  

 if (landedQuestion?.question) {
  setActiveQuestion(landedQuestion.question)

  setQuestionPhase('answer')
  setAnswerText('')
  setSubmittedAnswerId(null)
  setVoteRating(null)
  setAnswererId(null)
  setHasVoted(false)

  if (movementChannel) {
    await movementChannel.send({
      type: 'broadcast',
      event: 'question-reveal',
      payload: {
        questionId: landedQuestion.question_id,
      },
    })
  }
}
}

    const nextTurnIndex = await advanceTurn(
      roomId,
      currentTurnIndex
    )

    setCurrentTurnIndex(nextTurnIndex)
  } catch (error) {
    setErrorMessage(
      error instanceof Error
        ? error.message
        : 'Hod kostkou se nepodařil.'
    )
  } finally {
    setDiceLoading(false)
  }
}

{activeEvent && (
  <div className="event-overlay">
    <div className="event-card">
      <h2>🎲 {activeEvent.title}</h2>
      <p>{activeEvent.description}</p>
      <strong>
        {activeEvent.amount > 0
          ? `+${activeEvent.amount} Buzňáků`
          : `${activeEvent.amount} Buzňáků`}
      </strong>
      <button
        className="primary-button"
        onClick={() => setActiveEvent(null)}
      >
        Pokračovat
      </button>
    </div>
  </div>
)}



useEffect(() => {
  if (!roomId || (page !== 'lobby' && page !== 'game')) return

  let active = true

  const syncRoom = async () => {
    try {
      const [roomPlayers, roomStatus, turnIndex] = await Promise.all([
        getRoomPlayers(roomId),
        getRoomStatus(roomId),
        getCurrentTurnIndex(roomId),
      ])

      if (!active) return

      setPlayers(roomPlayers)
      console.log(
  'SYNC POZICE:',
  roomPlayers.map((p) => ({
    name: p.display_name,
    position: p.position,
  }))
)
      setCurrentTurnIndex(turnIndex)
  const savedState = await getSavedGameState(roomId)
 if (active && savedState) {
  const phase =
    roomStatus === 'finished'
      ? 'finished'
      : savedState.gamePhase ?? 'playing'

  setGamePhase(phase)
  setWinnerId(savedState.winnerId ?? null)

  if (
    phase === 'final_trading' ||
    phase === 'finished' ||
    roomStatus === 'playing'
  ) {
    if (!returnedToLobby) {
  setPage('game')
}
  }
}

if (
  !returnedToLobby &&
  (
    savedState.gamePhase === 'final_trading' ||
    savedState.gamePhase === 'finished' ||
    roomStatus === 'playing' ||
    roomStatus === 'finished'
  )
) {
  setPage('game')
}

if (savedState.gamePhase === 'final_trading') {
  setErrorMessage('🏛️ Hra je ve finálním obchodování!')
}

if (active && savedState && savedState.questionPhase) {
  setQuestionPhase(savedState.questionPhase)
  setSubmittedAnswerId(savedState.submittedAnswerId)
  setSubmittedAnswerText(savedState.submittedAnswerText)
  setSubmittedQuestionText(savedState.submittedQuestionText)
  setAnswererId(savedState.answererId)
  if (savedState.submittedAnswerId) {
  const [voteResult, myVote] = await Promise.all([
    supabase.rpc('get_answer_vote_result', {
      p_answer_id: savedState.submittedAnswerId,
    }),
   getPlayerVote(savedState.submittedAnswerId, currentUserId),
  ])

  if (voteResult.error) throw voteResult.error

  const result = voteResult.data?.[0]

if (result) {
  setVotesReceived(result.voters_count)
  setVoteTotal(result.total_votes)

  if (result.voting_complete) {
    setQuestionPhase('results')

    setTimeout(async () => {
      setQuestionPhase(null)
      setSubmittedAnswerId(null)
      setAnswererId(null)
      setHasVoted(false)
      setVoteRating(null)
      setVotesReceived(0)
      setVoteTotal(0)
      await saveGameState(roomId, {
  questionPhase: null,
  activeQuestionId: null,
  submittedAnswerId: null,
  submittedAnswerText: '',
  submittedQuestionText: '',
  answererId: null,
})
    }, 3000)
  }
}

  setHasVoted(myVote !== null)
  setVoteRating(myVote)
}

  if (savedState.activeQuestionId) {
    const allQuestions = await getGameQuestions()
    const restoredQuestion = allQuestions.find(
      (q) => q.id === savedState.activeQuestionId
    )

    if (restoredQuestion) {
      setActiveQuestion(restoredQuestion)
    }
  }
}

      if (roomStatus === 'playing') {
  setPage('game')

  const assignedQuestions = await getRoomQuestions(roomId)

console.log('NAČTENÉ OTÁZKY:', assignedQuestions)
console.log('POČET OTÁZEK:', assignedQuestions.length)

setRoomQuestions(assignedQuestions)
}
    } catch (error) {
      console.error('Chyba při synchronizaci místnosti:', error)
    }
  }

  syncRoom()

  const channel = subscribeToRoom(roomId, syncRoom)

  return () => {
    active = false
    channel.unsubscribe()
  }
}, [roomId, page])


  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteLink)
      setCopied(true)
    } catch {
      window.prompt('Zkopíruj pozvánkový odkaz:', inviteLink)
    }
  }

  async function loadMyQuestions() {
  if (!currentUserId) return

  setQuestionsLoading(true)
  setQuestionsError('')

  try {
    const questions = await getGameQuestions()
    setGameQuestions(questions)
    setMyQuestions(
      questions.filter((question) => question.created_by === currentUserId)
    )
  } catch (error) {
    setQuestionsError(
      error instanceof Error ? error.message : 'Otázky se nepodařilo načíst.'
    )
  } finally {
    setQuestionsLoading(false)
  }
}
async function handleCreateQuestion() {
  if (!currentUserId || !questionText.trim()) {
    setQuestionsError('Napiš nejprve otázku.')
    return
  }

  setQuestionSaving(true)
  setQuestionsError('')
  setQuestionsSuccess('')

  try {
    await createGameQuestion(
      currentUserId,
      questionText.trim(),
      questionType
    )

    setQuestionText('')
    setQuestionsSuccess('Otázka byla úspěšně přidána! 🎉')
    await loadMyQuestions()
  } catch (error) {
    setQuestionsError(
      error instanceof Error ? error.message : 'Otázku se nepodařilo uložit.'
    )
  } finally {
    setQuestionSaving(false)
  }
}
async function handleDeleteQuestion(questionId: string) {
  if (!window.confirm('Opravdu chceš tuto otázku smazat?')) return

  setQuestionsError('')
  setQuestionsSuccess('')

  try {
    await deleteGameQuestion(questionId)
    setQuestionsSuccess('Otázka byla odstraněna.')
    await loadMyQuestions()
  } catch (error) {
    setQuestionsError(
      error instanceof Error
        ? error.message
        : 'Otázku se nepodařilo odstranit.'
    )
  }
}
async function handleUpdateQuestion(
  questionId: string,
  questionText: string,
  questionType: 'yes_no' | 'open'
) {
  if (!questionText.trim()) {
    setQuestionsError('Text otázky nesmí být prázdný.')
    return
  }

  setQuestionsError('')
  setQuestionsSuccess('')

  try {
    await updateGameQuestion(
      questionId,
      questionText.trim(),
      questionType
    )
    setQuestionsSuccess('Otázka byla upravena.')
    await loadMyQuestions()
  } catch (error) {
    setQuestionsError(
      error instanceof Error
        ? error.message
        : 'Otázku se nepodařilo upravit.'
    )
  }
}
useEffect(() => {
  if (page !== 'questions') return

  let cancelled = false

  async function initializeQuestions() {
    try {
      if (!currentUserId) {
        const user = await ensureAnonymousSession()

        if (!cancelled) {
          setCurrentUserId(user.id)
        }

        async function handleDeleteQuestion(questionId: string) {
  if (!window.confirm('Opravdu chceš tuto otázku smazat?')) return

  setQuestionsError('')
  setQuestionsSuccess('')

  try {
    await deleteGameQuestion(questionId)
    setQuestionsSuccess('Otázka byla odstraněna.')
    await loadMyQuestions()
  } catch (error) {
    setQuestionsError(
      error instanceof Error
        ? error.message
        : 'Otázku se nepodařilo odstranit.'
    )
  }
}

        return
      }

      await loadMyQuestions()
    } catch (error) {
      if (!cancelled) {
        setQuestionsError(
          error instanceof Error
            ? error.message
            : 'Nepodařilo se inicializovat otázky.'
        )
      }
    }
  }

  initializeQuestions()

  return () => {
    cancelled = true
  }
}, [page, currentUserId])

  return (
    <main className="game">
      <div className="rainbow rainbow-one" />
      <div className="rainbow rainbow-two" />

      <header className="topbar">
        <div className="mini-logo">🏳️‍🌈</div>
        <span>OFICIÁLNÍ PORTÁL OBCE</span>
        <span className="version">EDICE 1.1</span>
      </header>

      <section className="content">
        <div className="village-icon">🏡</div>

        {page === 'home' && (
          <>
            <p className="eyebrow">VÍTEJTE V NAŠÍ MALÉ VELKÉ OBCI</p>
            <h1>HOMOKLÁDOVICE<span>NAD BUZNOU</span></h1>
            <p className="subtitle">
              Vesnice, kde je možné úplně všechno.
              <br />A kde se starostou může stát každý!
            </p>
            <div className="menu">
              <button className="primary-button" onClick={() => setPage('create')}>🎲 Nová hra</button>
              <button className="secondary-button" onClick={() => setPage('join')}>🚪 Připojit se ke hře</button>
              <button className="text-button" onClick={() => setPage('rules')}>📜 Pravidla hry</button>
              <button className="secondary-button" onClick={() => setPage('questions')}>
  📝 Moje otázky
</button>
            </div>
            <div className="game-facts">
              <div><strong>2–8</strong><span>HRÁČŮ</span></div>
              <div><strong>3 / 5</strong><span>KOL</span></div>
              <div><strong>∞</strong><span>ABSURDITY</span></div>
            </div>
          </>
        )}

        {page === 'create' && (
          <div className="panel">
            <p className="eyebrow">OBECNÍ ÚŘAD</p>
            <h2>Zakládáme novou hru</h2>
            <p>Nejdřív se nám představ, budoucí starosto!</p>
            <label htmlFor="playerName">Tvoje jméno</label>
            <input
              id="playerName"
              value={playerName}
              onChange={(event) => setPlayerName(event.target.value)}
              placeholder="Např. Peet"
              maxLength={20}
            />
            <label>Délka hry</label>
            <div className="round-options">
              <button className={rounds === 3 ? 'choice active' : 'choice'} onClick={() => setRounds(3)}>
                ⚡ Rychlá hra<strong>3 kola</strong>
              </button>
              <button className={rounds === 5 ? 'choice active' : 'choice'} onClick={() => setRounds(5)}>
                👑 Dlouhá hra<strong>5 kol</strong>
              </button>
            </div>
            <button className="primary-button" disabled={!playerName.trim()} onClick={createRoom}>
              Vytvořit místnost
            </button>
            <button className="text-button" onClick={() => setPage('home')}>← Zpět na úvod</button>
          </div>
        )}

       
{page === 'join' && (
  <div className="panel">
    <p className="eyebrow">ČEKÁRNA OBCE</p>
    <h2>Připojit se ke hře</h2>
    <p>Nejdřív se nám představ a zadej kód místnosti.</p>

    <label htmlFor="playerName">Tvoje jméno</label>
    <input
      id="playerName"
      value={playerName}
      onChange={(event) => setPlayerName(event.target.value)}
      placeholder="Např. Brenda"
      maxLength={20}
    />

    <label htmlFor="roomCode">Kód místnosti</label>
    <input
      id="roomCode"
      value={roomCode}
      onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
      placeholder="Např. BUZNA123"
      maxLength={12}
    />

    {errorMessage && (
      <p className="error-message">{errorMessage}</p>
    )}

    <button
      className="primary-button"
      disabled={!playerName.trim() || !roomCode.trim() || loading}
      onClick={joinRoom}
    >
      {loading ? 'Připojuji…' : 'Připojit se'}
    </button>

    <button className="text-button" onClick={() => setPage('home')}>
      ← Zpět na úvod
    </button>
  </div>
)}


        {page === 'lobby' && (
          <div className="panel lobby-panel">
            <p className="eyebrow">OBECNÍ ČEKÁRNA</p>
            <h2>Příprava na obecní volby</h2>
            <p className="lobby-intro">Místnost je připravena. Svolej svou politickou partu!</p>

            <div className="room-code-card">
              <span>KÓD MÍSTNOSTI</span>
              <strong>{activeRoom}</strong>
              <button className="secondary-button" onClick={() => {
                navigator.clipboard.writeText(activeRoom).then(() => setCopied(true)).catch(() => window.prompt('Zkopíruj kód:', activeRoom))
              }}>
                📋 Kopírovat kód
              </button>
            </div>

            <div className="invite-card">
              <strong>🔗 Pozvat kamarády odkazem</strong>
              <p>{inviteLink}</p>
              <button className="secondary-button" onClick={copyInvite}>
                {copied ? '✓ Zkopírováno' : 'Kopírovat pozvánkový odkaz'}
              </button>
            </div>

            <div className="lobby-settings">
              <div><span>DÉLKA HRY</span><strong>{rounds} kol</strong></div>
              <div>
                    <span>HRÁČI</span>
               <strong>{players.length} / 8</strong>
              </div>
              <div><span>STAV</span><strong>Čeká se na hráče</strong></div>
            </div>

         
<h3>Obyvatelé čekárny</h3>

{players.map((player, index) => (
  <div className="player-slot host-slot" key={player.id}>
    <span className="player-avatar">
      {index === 0 ? '👑' : '🎭'}
    </span>

    <div>
      <strong>{player.display_name}</strong>
      <small>
  Postava: {
    characters.find(
      (character) => character.id === player.character_id
    )?.name ?? 'Zatím nevybrána'
  }
</small>
      <small>
        {index === 0 ? 'Hostitel' : 'Obyvatel obce'}
      </small>
    </div>

    <span className="ready-label">
      {player.is_ready ? 'PŘIPRAVEN' : 'ČEKÁ'}
    </span>
  </div>
))}

            <p className="lobby-note">
  Každý obyvatel si musí vybrat svou postavu.
  Kdo bude starostou Homokládovic?
</p>

<button
  className="primary-button"
  onClick={() => setPage('characters')}
>
  🎭 Vybrat svou postavu
</button>

<div className="lobby-action-row">

  <button
    className="secondary-button"
    disabled={readyLoading || !selectedCharacter}
    onClick={async () => {
      if (!roomId || !currentUserId) return

      try {
        setReadyLoading(true)

        const me = players.find(
          (player) => player.user_id === currentUserId
        )

        await setPlayerReady(
          roomId,
          currentUserId,
          !me?.is_ready
        )

        const updatedPlayers = await getRoomPlayers(roomId)
        setPlayers(updatedPlayers)
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Nepodařilo se změnit připravenost'
        )
      } finally {
        setReadyLoading(false)
      }
    }}
  >
    {readyLoading
      ? 'Ukládám…'
      : players.find((player) => player.user_id === currentUserId)?.is_ready
        ? '↩️ Zrušit připravenost'
        : '✅ Jsem připraven'}
  </button>

  {currentUserId === roomHostId && (
    <button
      className="primary-button start-game-button"
      disabled={startLoading}
      onClick={handleStartGame}
    >
      {startLoading ? 'Spouštím hru…' : '👑 Spustit hru'}
    </button>
  )}

</div>

            <button className="text-button" onClick={() => {
              setPage('home')
              setCopied(false)
            }}>← Opustit čekárnu</button>
          </div>
        )}

{page === 'characters' && (
  <div className="panel character-panel">
    <p className="eyebrow">OBYVATELÉ HOMOKLÁDOVIC</p>
    <h2>Vyber si svou postavu</h2>
    <p className="lobby-intro">
      Každý obyvatel má své přednosti. A samozřejmě také své problémy.
    </p>

    <div className="character-grid">
      {characters.map((character) => {
  const takenBy = players.find(
    (player) =>
      player.character_id === character.id &&
      player.user_id !== currentUserId
  )

 return (
  <div
      key={character.id}
      disabled={!!takenBy}
      className={`character-card ${
        selectedCharacter === character.id ? 'selected' : ''
      } ${takenBy ? 'character-taken' : ''}`}
      onClick={async () => {
        if (!roomId || !currentUserId || takenBy) return

        try {
          await selectCharacter(roomId, currentUserId, character.id)
          setSelectedCharacter(character.id)

          const updatedPlayers = await getRoomPlayers(roomId)
          setPlayers(updatedPlayers)
          setErrorMessage('')
        } catch (error) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'Tato postava je již obsazená.'
          )
        }
      }}
    >
      <div className="character-avatar-wrap">
        {character.image ? (
          <img
            src={character.image}
            alt={character.name}
            className="character-avatar"
          />
        ) : (
          <span className="character-emoji">{character.emoji}</span>
        )}
      </div>

      <strong className="character-name">{character.name}</strong>
      <small className="character-nickname">{character.nickname}</small>

     

      {takenBy ? (
        <strong className="character-selected">
          🔒 Obsazeno: {takenBy.display_name}
        </strong>
      ) : selectedCharacter === character.id ? (
        <strong className="character-selected">✓ VYBRÁNO</strong>
      ) : null}
    </div>
  )
})}
    </div>

    <button
      className="primary-button"
      disabled={!selectedCharacter}
      onClick={() => setPage('lobby')}
    >
      Potvrdit postavu
    </button>

    <button
      className="text-button"
      onClick={() => setPage('lobby')}
    >
      ← Zpět do čekárny
    </button>
  </div>
)}

        {page === 'rules' && (
          <div className="panel rules-panel">
            <p className="eyebrow">OBECNÍ VYHLÁŠKA Č. 001</p>
            <h2>Pravidla obce</h2>
            <ul>
              <li>🎭 Každý hráč si vybere svou postavu.</li>
              <li>🎲 Házíš kostkou a putuješ po pěti čtvrtích.</li>
              <li>💰 Sbíráš Buzňáky a plníš absurdní úkoly.</li>
              <li>🗳️ Získáváš hlasy voličů.</li>
              <li>👑 Na konci se konají velké obecní volby!</li>
            </ul>
            <button className="primary-button" onClick={() => setPage('home')}>Zpět do obce</button>
          </div>
        )}       
{page === 'questions' && (
  <div className="panel rules-panel">
    <p className="eyebrow">OBECNÍ ARCHIV</p>
    <h2>Moje otázky</h2>

    <div className="question-form">
      <label htmlFor="questionText">Text otázky</label>
      <textarea
        id="questionText"
        value={questionText}
        onChange={(e) => setQuestionText(e.target.value)}
        placeholder="Například: Kdo by byl nejlepší starosta Homokládovic?"
        maxLength={500}
      />

      <label htmlFor="questionType">Typ otázky</label>
      <select
        id="questionType"
        value={questionType}
        onChange={(e) =>
          setQuestionType(e.target.value as 'yes_no' | 'open')
        }
      >
        <option value="open">Otevřená otázka</option>
        <option value="yes_no">ANO / NE</option>
      </select>

      <button
        className="primary-button"
        onClick={handleCreateQuestion}
        disabled={questionSaving}
      >
        {questionSaving ? 'Ukládám...' : '➕ Přidat otázku'}
      </button>
    </div>

    {questionsError && <p className="error-message">{questionsError}</p>}
    {questionsSuccess && <p>{questionsSuccess}</p>}

    <h3>Moje uložené otázky</h3>

    {questionsLoading ? (
      <p>Načítám otázky...</p>
    ) : myQuestions.length === 0 ? (
      <p>Zatím nemáš žádné otázky.</p>
    ) : (
      <ul>
       {myQuestions.map((question) => (
  <li key={question.id} className="question-list-item">
    <div className="question-content">
      {editingQuestionId === question.id ? (
  <div className="question-edit-form">
    <textarea
      value={editingQuestionText}
      onChange={(e) => setEditingQuestionText(e.target.value)}
      maxLength={500}
    />

    <select
      value={editingQuestionType}
      onChange={(e) =>
        setEditingQuestionType(e.target.value as 'yes_no' | 'open')
      }
    >
      <option value="open">Otevřená otázka</option>
      <option value="yes_no">ANO / NE</option>
    </select>
<div className="question-edit-actions">
    <button
      className="primary-button"
      onClick={async () => {
        await handleUpdateQuestion(
          question.id,
          editingQuestionText,
          editingQuestionType
        )
        setEditingQuestionId(null)
      }}
    >
      💾
    </button>

    <button
    title="Uložit změny"
aria-label="Uložit změny"
      className="secondary-button"
      onClick={() => setEditingQuestionId(null)}
    >
      Zrušit
    </button>
    </div>
  </div>
) : (
  <strong>{question.question_text}</strong>
)}
      <span>
        {question.question_type === 'yes_no'
          ? 'ANO / NE'
          : 'Otevřená otázka'}
      </span>
    </div>
<div className="question-actions">
    <button
  className="text-button"
  onClick={() => {
    setEditingQuestionId(question.id)
    setEditingQuestionText(question.question_text)
    setEditingQuestionType(question.question_type)
  }}
>
  ✏️
</button>
    <button
    title="Upravit otázku"
aria-label="Upravit otázku"
      className="text-button"
      onClick={() => handleDeleteQuestion(question.id)}
    >
      🗑️
    </button>
    </div>
  </li>
))}
      </ul>
    )}

    <button
    title="Smazat otázku"
aria-label="Smazat otázku"
      className="secondary-button"
      onClick={() => setPage('home')}
    >
      Zpět do obce
    </button>
  </div>
        )}
                {page === 'game' && (
  gamePhase === 'finished' ? (
  <div className="panel game-panel winner-panel">
    {(() => {
      const winner = players.find(p => p.user_id === winnerId)

      return (
        <>
          <p className="eyebrow">🏛️ OFICIÁLNÍ VÝSLEDEK VOLEB</p>

          <div className="winner-crown">👑</div>

          <h1>Máme nového starostu!</h1>

          <h2 className="winner-name">
            {winner?.display_name ?? 'Vítězný hráč'}
          </h2>

          <p className="winner-celebration">
            🎉 Gratulujeme k vítězství v Homokládovicích! 🎉
          </p>

          <div className="winner-stats">
            <div>
              <span>🗳️ Získané hlasy</span>
              <strong>{winner?.votes ?? 0}</strong>
            </div>

            <div>
              <span>💰 Buzňáky</span>
              <strong>{winner?.buznaky ?? 0}</strong>
            </div>
          </div>

          <p className="winner-finished">
            🔒 Hra byla ukončena. Děkujeme za účast!
          </p>
          <div className="winner-actions">
  <button
    className="primary-button"
    onClick={() => {
  setReturnedToLobby(true)
  setPage('lobby')
}}
  >
    🏠 Zpět do lobby
  </button>

  <button
    className="secondary-button"
    onClick={() => {
      const winner = players.find(p => p.user_id === winnerId)
      const text = `🏆 Starostou Homokládovic se stal ${winner?.display_name ?? 'vítěz'}! 🏛️`

      if (navigator.share) {
        navigator.share({ title: 'Homokládovice nad Buznou', text })
      } else {
        navigator.clipboard.writeText(text)
        setErrorMessage('Výsledek zkopírován!')
      }
    }}
  >
    📤 Sdílet výsledky
  </button>
</div>
        </>
      )
    })()}
  </div>
) : gamePhase === 'final_trading' ? (
  <div className="panel game-panel">
  <p className="eyebrow">🏛️ FINÁLE</p>
 
<h2>Závěrečné obchodování</h2>
<div className="trading-countdown">
  ⏳ Do konce obchodování zbývá:
  <strong>{tradingSecondsLeft} s</strong>
</div>

<div className="trade-balance">
  {(() => {
    const me = players.find(p => p.user_id === currentUserId)

    return (
      <>
        <div>
          💰 Buzňáky
          <strong>{me?.buznaky ?? 0}</strong>
        </div>
        <div>
          🗳️ Hlasy
          <strong>{me?.votes ?? 0}</strong>
        </div>
      </>
    )
  })()}
</div>


<div className="trade-actions">

  <div className="trade-section">
    <h3>🗳️ Směna za hlasy</h3>
    <p>2 Buzňáky = 1 hlas</p>

    <label>Počet Buzňáků</label>
    <input
      type="number"
      min={2}
      step={2}
      max={players.find(p => p.user_id === currentUserId)?.buznaky ?? 0}
      value={exchangeAmount}
      onChange={e => setExchangeAmount(Number(e.target.value))}
    />

    <p>Získáš {Math.floor(exchangeAmount / 2)} hlasů</p>

    <button className="primary-button" onClick={handleBuyVotes}>
      Směnit
    </button>
  </div>

  <div className="trade-section">
    <h3>🎁 Darování Buzňáků</h3>

    <select
      value={giftTargetId}
      onChange={e => setGiftTargetId(e.target.value)}
    >
      <option value="">Vyber hráče</option>
      {players
        .filter(p => p.user_id !== currentUserId)
        .map(p => (
          <option key={p.user_id} value={p.user_id}>
            {p.display_name}
          </option>
        ))}
    </select>

    <input
      type="number"
      min={1}
      max={players.find(p => p.user_id === currentUserId)?.buznaky ?? 0}
      value={giftAmount}
      onChange={e => setGiftAmount(Number(e.target.value))}
    />

    <button className="secondary-button" onClick={handleGiftBuznaky}>
      Darovat
    </button>
  </div>

</div>



<h3>📊 Přehled hráčů</h3>

<table className="trade-player-table">
  <thead>
    <tr>
      <th>Hráč</th>
      <th>💰 Buzňáky</th>
    </tr>
  </thead>
  <tbody>
    {players.map(p => (
      <tr key={p.user_id}>
        <td>{p.display_name}</td>
        <td>{p.buznaky ?? 0}</td>
      </tr>
    ))}
  </tbody>
</table>


{tradeMessage && <p>{tradeMessage}</p>}

  <button
  className="primary-button"
  onClick={handleFinishTrading}
>
  🏆 Ukončit obchodování a vyhlásit starostu
</button>
</div>
) : (               
  <div className="panel game-panel">
    <p className="eyebrow">OBECNÍ VOLBY</p>
    <div className="game-header-row">
  <h2>Homokládovice jdou do voleb! 🗳️</h2>
  <button
    className="secondary-button"
    onClick={handleLeaveGame}
  >
    🚪 Opustit hru
  </button>
</div>
   

    <p className="lobby-intro">
      Vítejte ve městě. Kdo získá nejvíce hlasů?
    </p>

<div className="game-board-wrapper">
  {activeQuestion && (
  <div className="question-overlay">
    <div className="question-card">
      <button
  className="question-close"
  onClick={() => setActiveQuestion(null)}
  aria-label="Zavřít otázku"
>
  ×
</button>
      <h2>❓ Otázka pro obecního kandidáta</h2>

      <p>{activeQuestion.question_text}</p>

      {questionPhase === 'answer' && (
        <>
          <textarea
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Napiš svou odpověď..."
          />

          <button
            className="primary-button"
            onClick={handleSubmitAnswer}
            disabled={!answerText.trim()}
          >
            Odeslat odpověď
          </button>
        </>
      )}
    </div>
  </div>
)}

{questionPhase === 'voting' &&
  submittedAnswerId &&
  answererId !== currentUserId && (
  <div className="voting-modal-overlay">
  <div className="voting-modal">
    <h3>🗳️ Hlasování</h3>
    <div className="vote-answer-context">
  <h4>❓ Otázka</h4>
  <p>{sharedQuestionText}</p>

  <h4>💬 Odpověď kandidáta</h4>
<p>
  <strong>{players.find(p => p.user_id === answererId)?.display_name ?? 'Kandidát'}:</strong>
  {' '}
  {sharedAnswerText}
</p>
</div>

    <p>
      Odpověď je na stole! Ostatní hráči ohodnotí kandidáta
      0 až 3 hlasy.
    </p>
{!hasVoted ? (
  <>
    {[0, 1, 2, 3].map((rating) => (
      <button
        key={rating}
        className={`primary-button ${
          voteRating === rating ? 'selected' : ''
        }`}
        onClick={() => setVoteRating(rating)}
      >
        {rating} hlasů
      </button>
    ))}

    <button
      className="primary-button"
      onClick={handleSubmitVote}
      disabled={voteRating === null}
    >
      Potvrdit hlasování
    </button>
  </>
) : (
  <p>✅ Tvůj hlas byl odevzdán. Děkujeme!</p>
)}
</div>
</div>
)}


{questionPhase === 'results' && submittedAnswerId && (
  <div className="voting-panel">
    <h3>🗳️ Výsledky hlasování</h3>
    

   

   
  </div>
)}

<div className="players-balance-panel">
  {players.map((player, index) => (
    <div
      key={player.user_id}
      className={`player-balance-card ${
        players[currentTurnIndex]?.user_id === player.user_id
          ? 'active-player'
          : ''
      }`}
    >
      <div className="player-balance-name">
        {player.display_name}
        {player.user_id === currentUserId && ' (Ty)'}
      </div>

      <div className="player-balance-coins">
  🪙 {player.buznaky ?? 0} Buzňáků
</div>

<div className="player-balance-votes">
  🗳️ {player.votes ?? 0} hlasů
</div>

      {players[currentTurnIndex]?.user_id === player.user_id && (
        <span className="player-turn-label">🎲 Na tahu</span>
      )}
    </div>
  ))}
</div>

  <GameBoard
  players={players}
  currentUserId={currentUserId}
  animatedPositions={animatedPositions}
  questions={gameQuestions}
  roomQuestions={roomQuestions}
  onRollDice={handleRollDice}
  diceResult={diceResult}
  voteStatus={{
  active: questionPhase === 'voting' && answererId === currentUserId,
  received: votesReceived,
  expected: players.length - 1,
}}
/>

  {activeEvent && (
    <div className="event-overlay">
      <div className="event-card">
        <h2>🎲 {activeEvent.title}</h2>
        <p>{activeEvent.description}</p>

        <strong>
          {activeEvent.amount > 0
            ? `+${activeEvent.amount} Buzňáků`
            : `${activeEvent.amount} Buzňáků`}
        </strong>

        <button
          className="primary-button"
          onClick={() => setActiveEvent(null)}
        >
          Pokračovat
        </button>
      </div>
    </div>
  )}
</div>


  </div>
) )}

      </section>

      <footer>
        <span>HOMOKLÁDOVICE NAD BUZNOU</span>
        <span>„KAŽDÝ HLAS SE POČÍTÁ!“</span>
      </footer>
    </main>
  )
}

export default App
